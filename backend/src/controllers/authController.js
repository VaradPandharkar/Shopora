import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  validateLogin,
  validateProfile,
  validateRegister,
} from '../validators/authValidator.js';

function signToken(user) {
  return jwt.sign({ userId: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

export function register(req, res, next) {
  try {
    const { name, email, password } = validateRegister(req.body);
    const db = getDb();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', {
        email: 'Email is already registered.',
      });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(name, email, passwordHash, 'customer');

    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export function login(req, res, next) {
  try {
    const { email, password } = validateLogin(req.body);
    const db = getDb();

    const row = db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email);

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw new AppError(401, 'Invalid email or password.');
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      created_at: row.created_at,
    };

    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export function getCurrentUser(req, res) {
  return res.json({ user: req.user });
}

export function updateCurrentUser(req, res, next) {
  try {
    const { name, email } = validateProfile(req.body);
    const db = getDb();
    const existing = db
      .prepare('SELECT id FROM users WHERE email = ? AND id != ?')
      .get(email, req.user.id);

    if (existing) {
      throw new AppError(409, 'An account with this email already exists.', {
        email: 'Email is already registered.',
      });
    }

    db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(
      name,
      email,
      req.user.id
    );
    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(req.user.id);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}
