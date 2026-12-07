import { getDb } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { validateProductInput } from '../validators/productValidator.js';

function parsePositiveId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid product ID.');
  }
  return id;
}

function parseProductRow(row) {
  if (!row) return null;
  let parsedImages = [];
  try {
    const raw = JSON.parse(row.images || '[]');
    if (Array.isArray(raw)) {
      parsedImages = raw.filter((item) => typeof item === 'string' && item.trim() !== '');
    }
  } catch {
    parsedImages = [];
  }

  if (row.image_url && !parsedImages.includes(row.image_url)) {
    parsedImages = [row.image_url, ...parsedImages];
  }

  return {
    ...row,
    images: parsedImages,
  };
}

export function listProducts(req, res, next) {
  try {
    const db = getDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const minPriceRaw = req.query.minPrice;
    const maxPriceRaw = req.query.maxPrice;
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

    const clauses = [];
    const params = [];

    if (search) {
      const pattern = `%${search}%`;
      clauses.push('(name LIKE ? OR description LIKE ? OR category LIKE ?)');
      params.push(pattern, pattern, pattern);
    }

    if (category && category.toLowerCase() !== 'all') {
      clauses.push('LOWER(category) = LOWER(?)');
      params.push(category);
    }

    if (tag && tag.toLowerCase() !== 'all') {
      clauses.push('LOWER(collection_tag) = LOWER(?)');
      params.push(tag);
    }

    if (minPriceRaw !== undefined && minPriceRaw !== '') {
      const minPrice = Number(minPriceRaw);
      if (!Number.isFinite(minPrice) || minPrice < 0) {
        throw new AppError(400, 'minPrice must be a valid non-negative number.');
      }
      clauses.push('price >= ?');
      params.push(minPrice);
    }

    if (maxPriceRaw !== undefined && maxPriceRaw !== '') {
      const maxPrice = Number(maxPriceRaw);
      if (!Number.isFinite(maxPrice) || maxPrice < 0) {
        throw new AppError(400, 'maxPrice must be a valid non-negative number.');
      }
      clauses.push('price <= ?');
      params.push(maxPrice);
    }

    const sortMap = {
      newest: 'id DESC',
      price_asc: 'price ASC, id DESC',
      price_desc: 'price DESC, id DESC',
      name_asc: 'name ASC, id DESC',
    };
    const orderBy = sortMap[sort] || sortMap.newest;

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM products ${whereSql} ORDER BY ${orderBy}`)
      .all(...params);

    const categoryRows = db
      .prepare('SELECT DISTINCT category FROM products ORDER BY category ASC')
      .all();

    return res.json({
      products: rows.map(parseProductRow),
      categories: categoryRows.map((r) => r.category),
    });
  } catch (err) {
    return next(err);
  }
}

export function getProduct(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    const db = getDb();
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);

    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    return res.json({ product: parseProductRow(product) });
  } catch (err) {
    return next(err);
  }
}

export function createProduct(req, res, next) {
  try {
    const data = validateProductInput(req.body);
    const db = getDb();

    const result = db
      .prepare(
        `INSERT INTO products (
           name, description, price, original_price, category, stock, image_url, images, collection_tag
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.name,
        data.description,
        data.price,
        data.original_price,
        data.category,
        data.stock,
        data.image_url,
        data.images,
        data.collection_tag
      );

    const product = db
      .prepare('SELECT * FROM products WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json({ product: parseProductRow(product) });
  } catch (err) {
    return next(err);
  }
}

export function updateProduct(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    const data = validateProductInput(req.body);
    const db = getDb();

    const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
    if (!existing) {
      throw new AppError(404, 'Product not found.');
    }

    db.prepare(
      `UPDATE products
       SET name = ?, description = ?, price = ?, original_price = ?, category = ?,
           stock = ?, image_url = ?, images = ?, collection_tag = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      data.name,
      data.description,
      data.price,
      data.original_price,
      data.category,
      data.stock,
      data.image_url,
      data.images,
      data.collection_tag,
      id
    );

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    return res.json({ product: parseProductRow(product) });
  } catch (err) {
    return next(err);
  }
}

export function deleteProduct(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    const db = getDb();

    const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
    if (result.changes === 0) {
      throw new AppError(404, 'Product not found.');
    }

    return res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}
