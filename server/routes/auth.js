import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const publicUser = ({ id, full_name, username, role, created_at }) => ({ id, fullName: full_name, username, role, createdAt: created_at });

router.post('/register', async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ error: 'Enter a full name between 2 and 100 characters.' });
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) return res.status(400).json({ error: 'Username must be 3–30 characters and may contain letters, numbers, dots, underscores or hyphens.' });
    if (password.length < 8 || password.length > 72) return res.status(400).json({ error: 'Password must contain 8–72 characters.' });
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) return res.status(409).json({ error: 'That username is already registered.' });
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare('INSERT INTO users (full_name, username, password_hash) VALUES (?, ?, ?)').run(fullName, username, hash);
    const user = db.prepare('SELECT id, full_name, username, role, created_at FROM users WHERE id = ?').get(Number(result.lastInsertRowid));
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Incorrect username or password.' });
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
    return res.json({ token, user: publicUser(user) });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, full_name, username, role, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Account not found.' });
  res.json({ user: publicUser(user) });
});

export default router;
