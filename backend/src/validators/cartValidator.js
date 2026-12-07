import { AppError } from '../middleware/errorHandler.js';

export function validateAddToCart(body) {
  const errors = {};
  const productId = Number(body?.productId);
  const quantity = body?.quantity === undefined ? 1 : Number(body.quantity);

  if (!Number.isInteger(productId) || productId <= 0) {
    errors.productId = 'Valid product ID is required.';
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
    errors.quantity = 'Quantity must be a whole number between 1 and 999.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Cart item validation failed.', errors);
  }

  return { productId, quantity };
}

export function validateUpdateCartItem(body) {
  const errors = {};
  const quantity = Number(body?.quantity);

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
    errors.quantity = 'Quantity must be a whole number between 1 and 999.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Cart update validation failed.', errors);
  }

  return { quantity };
}
