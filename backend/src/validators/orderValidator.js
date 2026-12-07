import { AppError } from '../middleware/errorHandler.js';

export const ALLOWED_ORDER_STATUSES = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const PHONE_REGEX = /^[+\d][\d\s\-()]{6,24}$/;

export function validateCreateOrder(body) {
  const errors = {};
  const customerName = typeof body?.customerName === 'string' ? body.customerName.trim() : '';
  const shippingAddress =
    typeof body?.shippingAddress === 'string' ? body.shippingAddress.trim() : '';
  const city = typeof body?.city === 'string' ? body.city.trim() : '';
  const postalCode = typeof body?.postalCode === 'string' ? body.postalCode.trim() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const billingAddress =
    typeof body?.billingAddress === 'string' ? body.billingAddress.trim() : shippingAddress;
  const billingCity =
    typeof body?.billingCity === 'string' ? body.billingCity.trim() : city;
  const billingPostalCode =
    typeof body?.billingPostalCode === 'string' ? body.billingPostalCode.trim() : postalCode;

  if (customerName.length < 2 || customerName.length > 100) {
    errors.customerName = 'Full name must be between 2 and 100 characters.';
  }
  if (shippingAddress.length < 5 || shippingAddress.length > 200) {
    errors.shippingAddress = 'Shipping address must be between 5 and 200 characters.';
  }
  if (city.length < 2 || city.length > 80) {
    errors.city = 'City must be between 2 and 80 characters.';
  }
  if (postalCode.length < 3 || postalCode.length > 20) {
    errors.postalCode = 'Postal code must be between 3 and 20 characters.';
  }
  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (billingAddress.length < 5 || billingAddress.length > 200) {
    errors.billingAddress = 'Billing address must be between 5 and 200 characters.';
  }
  if (billingCity.length < 2 || billingCity.length > 80) {
    errors.billingCity = 'Billing city must be between 2 and 80 characters.';
  }
  if (billingPostalCode.length < 3 || billingPostalCode.length > 20) {
    errors.billingPostalCode = 'Billing postal code must be between 3 and 20 characters.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Order validation failed.', errors);
  }

  return {
    customerName,
    shippingAddress,
    city,
    postalCode,
    phone,
    billingAddress,
    billingCity,
    billingPostalCode,
  };
}

export function validateOrderStatus(body) {
  const status = typeof body?.status === 'string' ? body.status.trim().toLowerCase() : '';
  if (!ALLOWED_ORDER_STATUSES.includes(status)) {
    throw new AppError(400, 'Invalid order status.', {
      status: `Status must be one of: ${ALLOWED_ORDER_STATUSES.join(', ')}.`,
    });
  }
  return status;
}
