import { Router } from 'express';
import { pool } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();
router.use(auth);

const STATUSES = ['new', 'paid', 'shipped', 'delivered', 'cancelled'];

// Собираем заказы вместе с позициями одним запросом (json_agg)
const SELECT_ORDERS = `
  SELECT o.id, o.status, o.total, o.address, o.created_at AS "createdAt",
         o.user_id AS "userId", u.email AS "userEmail",
         COALESCE(
           json_agg(
             json_build_object(
               'productId', i.product_id, 'title', i.title, 'price', i.price, 'quantity', i.quantity
             ) ORDER BY i.id
           ) FILTER (WHERE i.id IS NOT NULL),
           '[]'
         ) AS items
  FROM orders o
  JOIN users u ON u.id = o.user_id
  LEFT JOIN order_items i ON i.order_id = o.id
`;

// json_agg отдаёт price как число, но на всякий случай приводим
const normalize = (order) => ({
  ...order,
  items: order.items.map((i) => ({ ...i, price: Number(i.price) })),
});

// POST /api/orders  { items: [{ productId, quantity }], address }
// Цены и остатки берём из БД, а не от клиента — клиенту доверять нельзя
router.post('/', async (req, res, next) => {
  const address = String(req.body.address || '').trim();
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];

  if (address.length < 5 || address.length > 300) {
    return res.status(400).json({ message: 'Укажите адрес доставки (от 5 символов)' });
  }
  if (rawItems.length === 0) {
    return res.status(400).json({ message: 'Корзина пуста' });
  }

  // Склеиваем дубли и проверяем формат
  const wanted = new Map();
  for (const it of rawItems) {
    const productId = Number(it.productId);
    const quantity = Number(it.quantity);
    if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return res.status(400).json({ message: 'Некорректные данные в корзине' });
    }
    wanted.set(productId, (wanted.get(productId) ?? 0) + quantity);
  }

  const ids = [...wanted.keys()].sort((a, b) => a - b); // единый порядок блокировок — без взаимных зависаний
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // FOR UPDATE блокирует строки товаров, пока идёт оформление: два покупателя не купят один и тот же последний товар
    const { rows: products } = await client.query(
      `SELECT id, title, price, stock FROM products
       WHERE id = ANY($1::int[]) AND is_active = TRUE
       ORDER BY id FOR UPDATE`,
      [ids]
    );

    if (products.length !== ids.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Некоторые товары больше недоступны' });
    }

    let total = 0;
    for (const p of products) {
      const qty = wanted.get(p.id);
      if (p.stock < qty) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: `Недостаточно товара «${p.title}» на складе (осталось ${p.stock})` });
      }
      total += p.price * qty;
    }
    total = Math.round(total * 100) / 100;

    const orderRes = await client.query(
      'INSERT INTO orders (user_id, total, address) VALUES ($1, $2, $3) RETURNING id',
      [req.userId, total, address]
    );
    const orderId = orderRes.rows[0].id;

    for (const p of products) {
      const qty = wanted.get(p.id);
      await client.query(
        'INSERT INTO order_items (order_id, product_id, title, price, quantity) VALUES ($1, $2, $3, $4, $5)',
        [orderId, p.id, p.title, p.price, qty]
      );
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [qty, p.id]);
    }

    await client.query('COMMIT');

    const { rows } = await pool.query(`${SELECT_ORDERS} WHERE o.id = $1 GROUP BY o.id, u.email`, [orderId]);
    res.status(201).json(normalize(rows[0]));
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// Заказы текущего пользователя
router.get('/my', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `${SELECT_ORDERS} WHERE o.user_id = $1 GROUP BY o.id, u.email ORDER BY o.created_at DESC, o.id DESC`,
      [req.userId]
    );
    res.json(rows.map(normalize));
  } catch (err) {
    next(err);
  }
});

// Все заказы (только админ). Фильтр: ?status=
router.get('/admin/all', adminOnly, async (req, res, next) => {
  try {
    const params = [];
    let where = '';
    if (STATUSES.includes(req.query.status)) {
      params.push(req.query.status);
      where = 'WHERE o.status = $1';
    }
    const { rows } = await pool.query(
      `${SELECT_ORDERS} ${where} GROUP BY o.id, u.email ORDER BY o.created_at DESC, o.id DESC`,
      params
    );
    res.json(rows.map(normalize));
  } catch (err) {
    next(err);
  }
});

// Меняет статус заказа и, если нужно, возвращает товары на склад (отмена)
async function changeStatus(orderId, newStatus, { userId, isAdmin }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query('SELECT id, user_id, status FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
    const order = rows[0];
    if (!order || (!isAdmin && order.user_id !== userId)) {
      await client.query('ROLLBACK');
      return { code: 404, message: 'Заказ не найден' };
    }

    if (order.status === 'cancelled') {
      await client.query('ROLLBACK');
      return { code: 409, message: 'Отменённый заказ нельзя изменить' };
    }

    // Покупатель может только оплатить свой новый заказ или отменить его до оплаты
    if (!isAdmin) {
      const allowed =
        (newStatus === 'paid' && order.status === 'new') ||
        (newStatus === 'cancelled' && order.status === 'new');
      if (!allowed) {
        await client.query('ROLLBACK');
        return { code: 403, message: 'Это действие недоступно для текущего статуса заказа' };
      }
    }

    if (newStatus === 'cancelled') {
      await client.query(
        `UPDATE products p SET stock = p.stock + i.quantity
         FROM order_items i WHERE i.order_id = $1 AND i.product_id = p.id`,
        [orderId]
      );
    }

    await client.query('UPDATE orders SET status = $1 WHERE id = $2', [newStatus, orderId]);
    await client.query('COMMIT');
    return { code: 200 };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function loadOrder(id) {
  const { rows } = await pool.query(`${SELECT_ORDERS} WHERE o.id = $1 GROUP BY o.id, u.email`, [id]);
  return normalize(rows[0]);
}

// Админ: любой статус
router.patch('/:id/status', adminOnly, async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Некорректный статус' });

    const id = Number(req.params.id);
    const result = await changeStatus(id, status, { userId: req.userId, isAdmin: true });
    if (result.code !== 200) return res.status(result.code).json({ message: result.message });
    res.json(await loadOrder(id));
  } catch (err) {
    next(err);
  }
});

// Покупатель: имитация оплаты
router.post('/:id/pay', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await changeStatus(id, 'paid', { userId: req.userId, isAdmin: false });
    if (result.code !== 200) return res.status(result.code).json({ message: result.message });
    res.json(await loadOrder(id));
  } catch (err) {
    next(err);
  }
});

// Покупатель: отмена своего неоплаченного заказа
router.post('/:id/cancel', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const result = await changeStatus(id, 'cancelled', { userId: req.userId, isAdmin: false });
    if (result.code !== 200) return res.status(result.code).json({ message: result.message });
    res.json(await loadOrder(id));
  } catch (err) {
    next(err);
  }
});

export default router;
