import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  ALLOWED_ORDER_STATUSES,
  validateCreateOrder,
  validateOrderStatus,
} from '../validators/orderValidator.js';

function parseOrderId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid order ID.');
  }
  return id;
}

function attachItemsToOrders(db, orders) {
  if (orders.length === 0) return [];

  const placeholders = orders.map(() => '?').join(', ');
  const orderIds = orders.map((o) => o.id);
  const allItems = db
    .prepare(
      `SELECT id, order_id, product_id, product_name, unit_price, quantity
       FROM order_items
       WHERE order_id IN (${placeholders})
       ORDER BY id ASC`
    )
    .all(...orderIds);

  const itemsByOrder = new Map();
  for (const item of allItems) {
    if (!itemsByOrder.has(item.order_id)) {
      itemsByOrder.set(item.order_id, []);
    }
    itemsByOrder.get(item.order_id).push({
      ...item,
      lineTotal: Math.round(item.unit_price * item.quantity * 100) / 100,
    });
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) || [],
  }));
}

export function createOrder(req, res, next) {
  try {
    const shipping = validateCreateOrder(req.body);
    const db = getDb();

    db.exec('BEGIN IMMEDIATE');
    try {
      const cartItems = db
        .prepare(
          `SELECT
             c.product_id,
             c.quantity,
             p.name AS product_name,
             p.price AS unit_price,
             p.stock AS available_stock
           FROM cart_items c
           JOIN products p ON p.id = c.product_id
           WHERE c.user_id = ?
           ORDER BY c.id ASC`
        )
        .all(req.user.id);

      if (cartItems.length === 0) {
        throw new AppError(400, 'Your shopping cart is empty.');
      }

      let totalAmount = 0;
      for (const item of cartItems) {
        if (item.available_stock < item.quantity) {
          throw new AppError(
            409,
            `Insufficient stock for "${item.product_name}". Available: ${item.available_stock}, requested: ${item.quantity}.`
          );
        }
        totalAmount += item.unit_price * item.quantity;
      }
      totalAmount = Math.round(totalAmount * 100) / 100;

      const orderResult = db
        .prepare(
          `INSERT INTO orders (
             user_id, customer_name, shipping_address, city, postal_code, phone,
             billing_address, billing_city, billing_postal_code, total_amount, status
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
        )
        .run(
          req.user.id,
          shipping.customerName,
          shipping.shippingAddress,
          shipping.city,
          shipping.postalCode,
          shipping.phone,
          shipping.billingAddress,
          shipping.billingCity,
          shipping.billingPostalCode,
          totalAmount
        );

      const orderId = orderResult.lastInsertRowid;
      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?)`
      );
      const decrementStock = db.prepare(
        `UPDATE products
         SET stock = stock - ?, updated_at = datetime('now')
         WHERE id = ? AND stock >= ?`
      );

      for (const item of cartItems) {
        insertItem.run(
          orderId,
          item.product_id,
          item.product_name,
          item.unit_price,
          item.quantity
        );
        const stockUpdate = decrementStock.run(item.quantity, item.product_id, item.quantity);
        if (stockUpdate.changes === 0) {
          throw new AppError(409, `Insufficient stock for "${item.product_name}".`);
        }
      }

      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
      db.exec('COMMIT');

      const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const [orderWithItems] = attachItemsToOrders(db, [createdOrder]);
      return res.status(201).json({ order: orderWithItems });
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    return next(err);
  }
}

export function listMyOrders(req, res, next) {
  try {
    const db = getDb();
    const orders = db
      .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
      .all(req.user.id);

    return res.json({ orders: attachItemsToOrders(db, orders) });
  } catch (err) {
    return next(err);
  }
}

export function cancelMyOrder(req, res, next) {
  try {
    const orderId = parseOrderId(req.params.id);
    const db = getDb();

    db.exec('BEGIN IMMEDIATE');
    try {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      if (!order) {
        throw new AppError(404, 'Order not found.');
      }
      if (order.user_id !== req.user.id) {
        throw new AppError(403, 'You do not have permission to cancel this order.');
      }
      if (!['pending', 'processing'].includes(order.status)) {
        throw new AppError(409, 'Only pending or processing orders can be cancelled.');
      }

      const items = db
        .prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?')
        .all(orderId);
      const restoreStock = db.prepare(
        `UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?`
      );
      for (const item of items) {
        if (item.product_id !== null) {
          restoreStock.run(item.quantity, item.product_id);
        }
      }

      db.prepare(
        `UPDATE orders SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`
      ).run(orderId);
      db.exec('COMMIT');

      const cancelledOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const [orderWithItems] = attachItemsToOrders(db, [cancelledOrder]);
      return res.json({ order: orderWithItems });
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    return next(err);
  }
}

export function getOrderById(req, res, next) {
  try {
    const orderId = parseOrderId(req.params.id);
    const db = getDb();

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      throw new AppError(404, 'Order not found.');
    }

    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError(403, 'You do not have permission to view this order.');
    }

    const [orderWithItems] = attachItemsToOrders(db, [order]);
    return res.json({ order: orderWithItems });
  } catch (err) {
    return next(err);
  }
}

export function listAllOrders(req, res, next) {
  try {
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';

    let query = `
      SELECT o.*, u.email AS account_email, u.name AS account_name
      FROM orders o
      JOIN users u ON u.id = o.user_id
    `;
    const params = [];

    if (status && status !== 'all') {
      if (!ALLOWED_ORDER_STATUSES.includes(status)) {
        throw new AppError(400, 'Invalid status filter.');
      }
      query += ' WHERE o.status = ?';
      params.push(status);
    }

    query += ' ORDER BY o.id DESC';
    const orders = db.prepare(query).all(...params);

    return res.json({ orders: attachItemsToOrders(db, orders) });
  } catch (err) {
    return next(err);
  }
}

export function updateOrderStatus(req, res, next) {
  try {
    const orderId = parseOrderId(req.params.id);
    const nextStatus = validateOrderStatus(req.body);
    const db = getDb();

    db.exec('BEGIN IMMEDIATE');
    try {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      if (!order) {
        throw new AppError(404, 'Order not found.');
      }

      if (order.status === 'cancelled' && nextStatus !== 'cancelled') {
        throw new AppError(400, 'Cancelled orders cannot be reopened.');
      }

      if (order.status !== 'cancelled' && nextStatus === 'cancelled') {
        if (['shipped', 'delivered'].includes(order.status)) {
          throw new AppError(409, 'Shipped or delivered orders cannot be cancelled.');
        }
        const items = db
          .prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?')
          .all(orderId);
        const restoreStock = db.prepare(
          `UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?`
        );
        for (const item of items) {
          if (item.product_id !== null) {
            restoreStock.run(item.quantity, item.product_id);
          }
        }
      }

      db.prepare(
        `UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(nextStatus, orderId);

      db.exec('COMMIT');

      const updatedOrder = db
        .prepare(
          `SELECT o.*, u.email AS account_email, u.name AS account_name
           FROM orders o
           JOIN users u ON u.id = o.user_id
           WHERE o.id = ?`
        )
        .get(orderId);
      const [orderWithItems] = attachItemsToOrders(db, [updatedOrder]);
      return res.json({ order: orderWithItems });
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  } catch (err) {
    return next(err);
  }
}
