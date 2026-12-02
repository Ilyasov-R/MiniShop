import bcrypt from 'bcrypt';
import { pool } from './db.js';

const ADMIN = { email: 'admin@shop.local', password: 'admin123', name: 'Администратор', role: 'admin' };
const DEMO = { email: 'user@shop.local', password: 'user123', name: 'Покупатель', role: 'user' };

const CATEGORIES = ['Электроника', 'Одежда', 'Дом', 'Спорт'];

const img = (seed) => `https://picsum.photos/seed/${seed}/600/450`;

// [категория, название, описание, цена, остаток, seed картинки]
const PRODUCTS = [
  ['Электроника', 'Беспроводные наушники', 'Накладные наушники с шумоподавлением и до 30 часов работы.', 7990, 25, 'headphones'],
  ['Электроника', 'Умные часы', 'Пульс, сон, уведомления, защита от воды.', 9990, 15, 'smartwatch'],
  ['Электроника', 'Портативная колонка', 'Компактная колонка с мощным басом и Bluetooth 5.', 3490, 40, 'speaker'],
  ['Электроника', 'Механическая клавиатура', 'Тихие переключатели, подсветка, компактный формат.', 5490, 18, 'keyboard'],
  ['Одежда', 'Худи оверсайз', 'Плотный хлопок, капюшон на кулиске, карман-кенгуру.', 3290, 60, 'hoodie'],
  ['Одежда', 'Джинсы прямого кроя', 'Классические джинсы из плотного денима.', 4190, 35, 'jeans'],
  ['Одежда', 'Футболка базовая', 'Мягкий хлопок, не садится после стирки.', 990, 120, 'tshirt'],
  ['Дом', 'Настольная лампа', 'Регулируемая яркость и цветовая температура, USB-порт.', 2190, 30, 'lamp'],
  ['Дом', 'Плед флисовый', 'Тёплый и лёгкий плед 150×200 см.', 1590, 50, 'blanket'],
  ['Дом', 'Набор кружек', 'Четыре керамические кружки по 350 мл.', 1290, 45, 'mugs'],
  ['Спорт', 'Коврик для йоги', 'Нескользящий коврик 183×61 см, толщина 6 мм.', 1790, 40, 'yogamat'],
  ['Спорт', 'Гантели разборные', 'Пара разборных гантелей до 20 кг каждая.', 6490, 12, 'dumbbells'],
];

try {
  // Пользователи: создаём, если ещё нет
  for (const u of [ADMIN, DEMO]) {
    const hash = await bcrypt.hash(u.password, 10);
    await pool.query(
      `INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [u.email, u.name, hash, u.role]
    );
  }

  for (const name of CATEGORIES) {
    await pool.query('INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [name]);
  }

  // Товары добавляем только в пустую таблицу, чтобы повторный запуск не плодил дубли
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM products');
  if (rows[0].n === 0) {
    for (const [category, title, description, price, stock, seed] of PRODUCTS) {
      await pool.query(
        `INSERT INTO products (category_id, title, description, price, stock, image_url)
         VALUES ((SELECT id FROM categories WHERE name = $1), $2, $3, $4, $5, $6)`,
        [category, title, description, price, stock, img(seed)]
      );
    }
  }

  console.log('Данные загружены.');
  console.log(`Администратор: ${ADMIN.email} / ${ADMIN.password}`);
  console.log(`Покупатель:    ${DEMO.email} / ${DEMO.password}`);
} catch (err) {
  console.error('Ошибка seed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
