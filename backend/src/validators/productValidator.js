import { AppError } from '../middleware/errorHandler.js';

function isValidImageUrl(value) {
  if (!value) return true;
  if (value.startsWith('/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeImagesList(rawImages, primaryImageUrl) {
  let list = [];
  if (Array.isArray(rawImages)) {
    list = rawImages.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean);
  } else if (typeof rawImages === 'string' && rawImages.trim()) {
    list = rawImages
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  for (const url of list) {
    if (!isValidImageUrl(url)) {
      return { valid: false, list: [] };
    }
  }

  const combined = [];
  if (primaryImageUrl) combined.push(primaryImageUrl);
  for (const url of list) {
    if (!combined.includes(url)) {
      combined.push(url);
    }
  }

  return { valid: true, list: combined };
}

export function validateProductInput(body) {
  const errors = {};
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  const imageUrl = typeof body?.imageUrl === 'string'
    ? body.imageUrl.trim()
    : typeof body?.image_url === 'string'
      ? body.image_url.trim()
      : '';

  const rawOriginalPrice =
    body?.originalPrice !== undefined ? body.originalPrice : body?.original_price;
  const collectionTag = typeof body?.collectionTag === 'string'
    ? body.collectionTag.trim()
    : typeof body?.collection_tag === 'string'
      ? body.collection_tag.trim()
      : '';

  const price = Number(body?.price);
  const stock = Number(body?.stock);

  let originalPrice = null;
  if (rawOriginalPrice !== undefined && rawOriginalPrice !== null && rawOriginalPrice !== '') {
    const parsedOrig = Number(rawOriginalPrice);
    if (!Number.isFinite(parsedOrig) || parsedOrig < 0 || parsedOrig > 10000000) {
      errors.originalPrice = 'Original price (MRP) must be a valid non-negative number.';
    } else if (Number.isFinite(price) && parsedOrig > 0 && parsedOrig < price) {
      errors.originalPrice = 'Original price (MRP) must be greater than or equal to selling price.';
    } else {
      originalPrice = parsedOrig > 0 ? Math.round(parsedOrig * 100) / 100 : null;
    }
  }

  if (name.length < 2 || name.length > 120) {
    errors.name = 'Product name must be between 2 and 120 characters.';
  }
  if (description.length < 10 || description.length > 2000) {
    errors.description = 'Description must be between 10 and 2000 characters.';
  }
  if (!Number.isFinite(price) || price < 0 || price > 10000000) {
    errors.price = 'Price must be a valid non-negative number.';
  }
  if (category.length < 2 || category.length > 60) {
    errors.category = 'Category must be between 2 and 60 characters.';
  }
  if (!Number.isInteger(stock) || stock < 0 || stock > 1000000) {
    errors.stock = 'Stock must be a non-negative whole number.';
  }
  if (!isValidImageUrl(imageUrl)) {
    errors.imageUrl = 'Image URL must be a valid http(s) URL or relative path starting with /.';
  }
  if (collectionTag.length > 40) {
    errors.collectionTag = 'Collection tag must be 40 characters or fewer.';
  }

  const normalizedImages = normalizeImagesList(body?.images, imageUrl);
  if (!normalizedImages.valid) {
    errors.images = 'All gallery image URLs must be valid http(s) URLs or relative paths starting with /.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Product validation failed.', errors);
  }

  return {
    name,
    description,
    price: Math.round(price * 100) / 100,
    original_price: originalPrice,
    category,
    stock,
    image_url: imageUrl,
    images: JSON.stringify(normalizedImages.list),
    collection_tag: collectionTag,
  };
}
