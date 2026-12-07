import { AppError } from '../middleware/errorHandler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(body) {
  const errors = {};
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 80) {
    errors.name = 'Name must be between 2 and 80 characters.';
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    errors.email = 'Please provide a valid email address.';
  }
  if (password.length < 6 || password.length > 100) {
    errors.password = 'Password must be between 6 and 100 characters.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Validation failed.', errors);
  }

  return { name, email, password };
}

export function validateLogin(body) {
  const errors = {};
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please provide a valid email address.';
  }
  if (!password) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Validation failed.', errors);
  }

  return { email, password };
}

export function validateProfile(body) {
  const errors = {};
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

  if (name.length < 2 || name.length > 80) {
    errors.name = 'Name must be between 2 and 80 characters.';
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    errors.email = 'Please provide a valid email address.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError(400, 'Profile validation failed.', errors);
  }

  return { name, email };
}
