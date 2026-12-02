import { Router } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../db.js';
import { auth, signToken } from '../middleware/auth.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (row) => ({ id: row.id, email: row.email, name: row.name, role: row.role });

router.post('/register', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim().slice(0, 100);
    const password = String(req.body.password || '');

    if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Некорректный email' });
    if (password.length < 6) return res.status(400).json({ message: 'Пароль — минимум 6 символов' });

    const exists = await pool.query('SELECT 1 FROM users WHERE email = $1', [email]);
    if (exists.rowCount > 0) {
      return res.status(409).json({ message: 'Пользователь с таким email уже есть' });
    }

    const hash = await bcrypt.hash(password, 10);
    // Роль при регистрации всегда user: администратора нельзя создать через API
    const { rows } = await pool.query(
      `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3)
       RETURNING id, email, name, role`,
      [email, name, hash]
    );
    const user = publicUser(rows[0]);
    res.status(201).json({ user, token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const row = rows[0];
    const ok = row && (await bcrypt.compare(password, row.password_hash));
    if (!ok) return res.status(401).json({ message: 'Неверный email или пароль' });

    const user = publicUser(row);
    res.json({ user, token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', auth, async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id, email, name, role FROM users WHERE id = $1', [req.userId]);
    if (!rows[0]) return res.status(401).json({ message: 'Пользователь не найден' });
    res.json({ user: publicUser(rows[0]) });
  } catch (err) {
    next(err);
  }
});

export default router;
