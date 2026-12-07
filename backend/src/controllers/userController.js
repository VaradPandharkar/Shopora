import { getDb } from '../db/connection.js';

export function listUsers(_req, res, next) {
  try {
    const users = getDb()
      .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY id DESC')
      .all();
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
}
