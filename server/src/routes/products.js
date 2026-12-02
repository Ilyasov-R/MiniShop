import { Router } from 'express';
import { pool } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();

const SELECT_PRODUCT = `
  SELECT p.id, p.title, p.description, p.price, p.stock,
         p.image_url AS "imageUrl", p.category_id AS "categoryId", c.name AS "categoryName"
  FROM products p
  JOIN categories c ON c.id = p.category_id
`;

const SORTS = {
  new: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id ASC',
};

// Проверка тела запроса для создания и изменения товара
async function validateBody(body) {
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const imageUrl = String(body.imageUrl || '').trim();
  const price = Number(body.price);
  const stock = Number(body.stock);
  const categoryId = Number(body.categoryId);

  if (!title || title.length > 150) return { error: 'Название: от 1 до 150 символов' };
  if (!Number.isFinite(price) || price < 0 || price > 1e7) return { error: 'Некорректная цена' };
  if (!Number.isInteger(stock) || stock < 0) return { error: 'Остаток должен быть целым числом от 0' };
  if (imageUrl.length > 500) return { error: 'Ссылка на картинку слишком длинная' };
  if (!Number.isInteger(categoryId)) return { error: 'Выберите категорию' };

  const cat = await pool.query('SELECT 1 FROM categories WHERE id = $1', [categoryId]);
  if (cat.rowCount === 0) return { error: 'Категория не найдена' };

  return { value: { title, description, imageUrl, price: Math.round(price * 100) / 100, stock, categoryId } };
}

// GET /api/products?q=&categoryId=&minPrice=&maxPrice=&sort=&page=&limit=
router.get('/', async (req, res, next) => {
  try {
    const { q, categoryId, minPrice, maxPrice } = req.query;
    const sort = SORTS[req.query.sort] ?? SORTS.new;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 8));

    const where = ['p.is_active = TRUE'];
    const params = [];
    const add = (sql, value) => {
      params.push(value);
      // один и тот же параметр можно использовать в условии несколько раз
      where.push(sql.replaceAll('?', `$${params.length}`));
    };

    if (q) add('(p.title ILIKE ? OR p.description ILIKE ?)', `%${String(q).trim()}%`);
    if (categoryId) add('p.category_id = ?', Number(categoryId));
    if (minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))) add('p.price >= ?', Number(minPrice));
    if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))) add('p.price <= ?', Number(maxPrice));

    const whereSql = where.join(' AND ');

    const totalRes = await pool.query(`SELECT COUNT(*)::int AS total FROM products p WHERE ${whereSql}`, params);
    const total = totalRes.rows[0].total;

    const listParams = [...params, limit, (page - 1) * limit];
    const { rows } = await pool.query(
      `${SELECT_PRODUCT}
       WHERE ${whereSql}
       ORDER BY ${sort}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    res.json({ items: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(404).json({ message: 'Товар не найден' });

    const { rows } = await pool.query(`${SELECT_PRODUCT} WHERE p.id = $1 AND p.is_active = TRUE`, [id]);
    if (!rows[0]) return res.status(404).json({ message: 'Товар не найден' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.post('/', auth, adminOnly, async (req, res, next) => {
  try {
    const { error, value } = await validateBody(req.body);
    if (error) return res.status(400).json({ message: error });

    const inserted = await pool.query(
      `INSERT INTO products (category_id, title, description, price, stock, image_url)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [value.categoryId, value.title, value.description, value.price, value.stock, value.imageUrl]
    );
    const { rows } = await pool.query(`${SELECT_PRODUCT} WHERE p.id = $1`, [inserted.rows[0].id]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', auth, adminOnly, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { error, value } = await validateBody(req.body);
    if (error) return res.status(400).json({ message: error });

    const result = await pool.query(
      `UPDATE products
       SET category_id = $1, title = $2, description = $3, price = $4, stock = $5, image_url = $6
       WHERE id = $7 AND is_active = TRUE`,
      [value.categoryId, value.title, value.description, value.price, value.stock, value.imageUrl, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: 'Товар не найден' });

    const { rows } = await pool.query(`${SELECT_PRODUCT} WHERE p.id = $1`, [id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// Мягкое удаление: товар пропадает из каталога, но старые заказы остаются целыми
router.delete('/:id', auth, adminOnly, async (req, res, next) => {
  try {
    const result = await pool.query(
      'UPDATE products SET is_active = FALSE WHERE id = $1 AND is_active = TRUE',
      [Number(req.params.id)]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: 'Товар не найден' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
