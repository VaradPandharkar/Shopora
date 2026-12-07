import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { validateAddToCart, validateUpdateCartItem } from '../validators/cartValidator.js';

function parseProductId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid product ID.');
  }
  return id;
}

function buildCartResponse(db, userId) {
  const rows = db
    .prepare(
      `SELECT
         c.id,
         c.product_id,
         c.quantity,
         p.name,
         p.price,
         p.category,
         p.stock,
         p.image_url
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.id ASC`
    )
    .all(userId);

  let itemCount = 0;
  let subtotal = 0;

  const items = rows.map((row) => {
    const lineTotal = Math.round(row.price * row.quantity * 100) / 100;
    itemCount += row.quantity;
    subtotal += lineTotal;
    return {
      ...row,
      lineTotal,
    };
  });

  return {
    items,
    itemCount,
    subtotal: Math.round(subtotal * 100) / 100,
  };
}

export function getCart(req, res, next) {
  try {
    const db = getDb();
    return res.json(buildCartResponse(db, req.user.id));
  } catch (err) {
    return next(err);
  }
}

export function addToCart(req, res, next) {
  try {
    const { productId, quantity } = validateAddToCart(req.body);
    const db = getDb();

    const product = db.prepare('SELECT id, name, stock FROM products WHERE id = ?').get(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    if (product.stock <= 0) {
      throw new AppError(409, `${product.name} is currently out of stock.`);
    }

    const existing = db
      .prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?')
      .get(req.user.id, productId);

    const nextQuantity = existing ? existing.quantity + quantity : quantity;
    if (nextQuantity > product.stock) {
      throw new AppError(
        409,
        `Only ${product.stock} unit(s) of ${product.name} are available in stock.`
      );
    }

    if (existing) {
      db.prepare(
        `UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(nextQuantity, existing.id);
    } else {
      db.prepare(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)'
      ).run(req.user.id, productId, nextQuantity);
    }

    return res.status(existing ? 200 : 201).json(buildCartResponse(db, req.user.id));
  } catch (err) {
    return next(err);
  }
}

export function updateCartItem(req, res, next) {
  try {
    const productId = parseProductId(req.params.productId);
    const { quantity } = validateUpdateCartItem(req.body);
    const db = getDb();

    const existing = db
      .prepare('SELECT id FROM cart_items WHERE user_id = ? AND product_id = ?')
      .get(req.user.id, productId);

    if (!existing) {
      throw new AppError(404, 'Item not found in your shopping cart.');
    }

    const product = db.prepare('SELECT id, name, stock FROM products WHERE id = ?').get(productId);
    if (!product) {
      throw new AppError(404, 'Product no longer exists.');
    }

    if (quantity > product.stock) {
      throw new AppError(
        409,
        `Only ${product.stock} unit(s) of ${product.name} are available in stock.`
      );
    }

    db.prepare(
      `UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(quantity, existing.id);

    return res.json(buildCartResponse(db, req.user.id));
  } catch (err) {
    return next(err);
  }
}

export function removeCartItem(req, res, next) {
  try {
    const productId = parseProductId(req.params.productId);
    const db = getDb();

    const result = db
      .prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?')
      .run(req.user.id, productId);

    if (result.changes === 0) {
      throw new AppError(404, 'Item not found in your shopping cart.');
    }

    return res.json(buildCartResponse(db, req.user.id));
  } catch (err) {
    return next(err);
  }
}

export function clearCart(req, res, next) {
  try {
    const db = getDb();
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
    return res.json(buildCartResponse(db, req.user.id));
  } catch (err) {
    return next(err);
  }
}
