import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { createDatabase, setDb } from '../src/db/connection.js';
import { initializeSchema } from '../src/db/schema.js';
import { seedDatabase } from '../src/db/seed.js';

let server;
let baseUrl;
let db;

async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

describe('E-Commerce REST API integration tests', () => {
  let customerToken;
  let adminToken;
  let createdProductId;
  let placedOrderId;

  before(async () => {
    db = createDatabase(':memory:');
    seedDatabase(db);
    setDb(db);

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  it('adds billing columns to existing order tables without dropping data', () => {
    const legacyDb = new DatabaseSync(':memory:');
    legacyDb.exec(`
      CREATE TABLE orders (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL,
        customer_name TEXT NOT NULL,
        shipping_address TEXT NOT NULL,
        city TEXT NOT NULL,
        postal_code TEXT NOT NULL,
        phone TEXT NOT NULL,
        total_amount REAL NOT NULL,
        status TEXT NOT NULL
      );
      INSERT INTO orders (user_id, customer_name, shipping_address, city, postal_code, phone, total_amount, status)
      VALUES (1, 'Legacy Customer', '12 Old Street', 'Pune', '411001', '+91 98765 43210', 100, 'pending');
    `);

    initializeSchema(legacyDb);
    const migratedOrder = legacyDb.prepare('SELECT * FROM orders WHERE id = 1').get();
    assert.equal(migratedOrder.billing_address, '');
    assert.equal(migratedOrder.billing_city, '');
    assert.equal(migratedOrder.billing_postal_code, '');
    assert.equal(migratedOrder.customer_name, 'Legacy Customer');
    legacyDb.close();
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (db) {
      db.close();
    }
  });

  it('registers and logs in a customer with validation', async () => {
    const badReg = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'not-an-email', password: '123' },
    });
    assert.equal(badReg.status, 400);
    assert.ok(badReg.data.details.name);
    assert.ok(badReg.data.details.email);
    assert.ok(badReg.data.details.password);

    const reg = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'Password123',
        role: 'admin',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'customer');
    assert.ok(reg.data.token);

    const dup = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'Aarav Sharma', email: 'aarav@example.com', password: 'Password123' },
    });
    assert.equal(dup.status, 409);

    const badLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'WrongPassword' },
    });
    assert.equal(badLogin.status, 401);

    const login = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@example.com', password: 'Password123' },
    });
    assert.equal(login.status, 200);
    customerToken = login.data.token;

    const updatedProfile = await apiRequest('/api/auth/me', {
      method: 'PUT',
      token: customerToken,
      body: { name: 'Aarav Updated', email: 'aarav.updated@example.com' },
    });
    assert.equal(updatedProfile.status, 200);
    assert.equal(updatedProfile.data.user.name, 'Aarav Updated');
    assert.equal(updatedProfile.data.user.email, 'aarav.updated@example.com');

    const duplicateProfileEmail = await apiRequest('/api/auth/me', {
      method: 'PUT',
      token: customerToken,
      body: { name: 'Aarav Updated', email: config.adminEmail },
    });
    assert.equal(duplicateProfileEmail.status, 409);

    const adminLogin = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: config.adminEmail, password: config.adminPassword },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    adminToken = adminLogin.data.token;

    const userListUnauthorized = await apiRequest('/api/users', { token: customerToken });
    assert.equal(userListUnauthorized.status, 403);
    const userList = await apiRequest('/api/users', { token: adminToken });
    assert.equal(userList.status, 200);
    assert.ok(userList.data.users.some((user) => user.email === 'aarav.updated@example.com'));
    assert.ok(userList.data.users.every((user) => !('password_hash' in user)));
    const anonymousUserList = await apiRequest('/api/users');
    assert.equal(anonymousUserList.status, 401);
  });

  it('browses, searches, and filters seeded INR products with galleries', async () => {
    const allRes = await apiRequest('/api/products');
    assert.equal(allRes.status, 200);
    assert.ok(allRes.data.products.length >= 15);
    assert.ok(allRes.data.categories.includes('Electronics'));
    assert.ok(allRes.data.categories.includes('Footwear'));

    const searchRes = await apiRequest('/api/products?search=Headphones');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.products.length, 1);
    assert.match(searchRes.data.products[0].name, /Headphones/);
    assert.ok(Array.isArray(searchRes.data.products[0].images));
    assert.ok(searchRes.data.products[0].images.length >= 2);
    assert.equal(searchRes.data.products[0].price, 12999);

    const filterRes = await apiRequest('/api/products?category=Footwear&minPrice=5000');
    assert.equal(filterRes.status, 200);
    assert.ok(filterRes.data.products.every((p) => p.category === 'Footwear' && p.price >= 5000));

    const detailRes = await apiRequest(`/api/products/${searchRes.data.products[0].id}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.product.id, searchRes.data.products[0].id);

    const missingRes = await apiRequest('/api/products/99999');
    assert.equal(missingRes.status, 404);

    const ascending = await apiRequest('/api/products?sort=price_asc');
    const descending = await apiRequest('/api/products?sort=price_desc');
    assert.ok(ascending.data.products[0].price <= ascending.data.products.at(-1).price);
    assert.ok(descending.data.products[0].price >= descending.data.products.at(-1).price);
  });

  it('enforces admin authorization for product CRUD with gallery & MRP', async () => {
    const unauth = await apiRequest('/api/products', {
      method: 'POST',
      body: {
        name: 'Unauthorized Item',
        description: 'Should not succeed without auth',
        price: 999,
        category: 'Test',
        stock: 5,
      },
    });
    assert.equal(unauth.status, 401);

    const customerAttempt = await apiRequest('/api/products', {
      method: 'POST',
      token: customerToken,
      body: {
        name: 'Customer Item',
        description: 'Customers cannot create products',
        price: 999,
        category: 'Test',
        stock: 5,
      },
    });
    assert.equal(customerAttempt.status, 403);

    const createRes = await apiRequest('/api/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Studio Monitor Speaker',
        description: 'Compact powered reference speaker with balanced frequency response.',
        price: 14999,
        originalPrice: 17999,
        category: 'Electronics',
        stock: 5,
        imageUrl: '/images/headphones-1.jpg',
        images: ['/images/headphones-1.jpg', '/images/headphones-2.jpg'],
        collectionTag: 'Featured',
      },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.data.product.original_price, 17999);
    assert.equal(createRes.data.product.images.length, 2);
    createdProductId = createRes.data.product.id;

    const updateRes = await apiRequest(`/api/products/${createdProductId}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        name: 'Studio Monitor Speaker Pro',
        description: 'Updated powered reference speaker with balanced frequency response.',
        price: 15999,
        originalPrice: 18999,
        category: 'Electronics',
        stock: 4,
        imageUrl: '/images/headphones-1.jpg',
        images: ['/images/headphones-1.jpg', '/images/headphones-2.jpg'],
        collectionTag: 'Popular',
      },
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.product.price, 15999);
    assert.equal(updateRes.data.product.stock, 4);
    assert.equal(updateRes.data.product.collection_tag, 'Popular');
  });

  it('manages shopping cart in DB and processes INR orders atomically', async () => {
    const addRes = await apiRequest('/api/cart', {
      method: 'POST',
      token: customerToken,
      body: { productId: createdProductId, quantity: 2 },
    });
    assert.equal(addRes.status, 201);
    assert.equal(addRes.data.itemCount, 2);
    assert.equal(addRes.data.subtotal, 31998);

    const overStock = await apiRequest(`/api/cart/${createdProductId}`, {
      method: 'PUT',
      token: customerToken,
      body: { quantity: 10 },
    });
    assert.equal(overStock.status, 409);

    const updateCart = await apiRequest(`/api/cart/${createdProductId}`, {
      method: 'PUT',
      token: customerToken,
      body: { quantity: 3 },
    });
    assert.equal(updateCart.status, 200);
    assert.equal(updateCart.data.itemCount, 3);

    const badOrder = await apiRequest('/api/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        customerName: 'J',
        shippingAddress: '123',
        city: '',
        postalCode: '1',
        phone: 'bad',
      },
    });
    assert.equal(badOrder.status, 400);

    const orderRes = await apiRequest('/api/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        customerName: 'Aarav Sharma',
        shippingAddress: '42 Indiranagar 100ft Road',
        city: 'Bengaluru',
        postalCode: '560038',
        phone: '+91 98765 43210',
        totalAmount: 1,
        items: [{ productId: createdProductId, quantity: 1, price: 1 }],
      },
    });
    assert.equal(orderRes.status, 201);
    placedOrderId = orderRes.data.order.id;
    assert.equal(orderRes.data.order.status, 'pending');
    assert.equal(orderRes.data.order.total_amount, 47997);
    assert.equal(orderRes.data.order.items.length, 1);
    assert.equal(
      orderRes.data.order.billing_address,
      orderRes.data.order.shipping_address
    );

    const emptyCart = await apiRequest('/api/cart', { token: customerToken });
    assert.equal(emptyCart.status, 200);
    assert.equal(emptyCart.data.items.length, 0);

    const productAfter = await apiRequest(`/api/products/${createdProductId}`);
    assert.equal(productAfter.data.product.stock, 1);
  });

  it('allows admin to view and update orders and delete products', async () => {
    const customerAllOrders = await apiRequest('/api/orders', { token: customerToken });
    assert.equal(customerAllOrders.status, 403);

    const adminOrders = await apiRequest('/api/orders', { token: adminToken });
    assert.equal(adminOrders.status, 200);
    assert.ok(adminOrders.data.orders.some((o) => o.id === placedOrderId));

    const shipRes = await apiRequest(`/api/orders/${placedOrderId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'shipped' },
    });
    assert.equal(shipRes.status, 200);
    assert.equal(shipRes.data.order.status, 'shipped');

    const cancelShipped = await apiRequest(`/api/orders/${placedOrderId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'cancelled' },
    });
    assert.equal(cancelShipped.status, 409);

    const delRes = await apiRequest(`/api/products/${createdProductId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delRes.status, 200);

    const orderDetail = await apiRequest(`/api/orders/${placedOrderId}`, {
      token: customerToken,
    });
    assert.equal(orderDetail.status, 200);
    assert.equal(orderDetail.data.order.items[0].product_name, 'Studio Monitor Speaker Pro');
  });

  it('cancels eligible customer orders with ownership checks and stock restoration', async () => {
    const shippedCancel = await apiRequest(`/api/orders/${placedOrderId}/cancel`, {
      method: 'PATCH',
      token: customerToken,
    });
    assert.equal(shippedCancel.status, 409);

    const registration = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Mira Patel',
        email: 'mira@example.com',
        password: 'Password123',
      },
    });
    assert.equal(registration.status, 201);
    const secondCustomerToken = registration.data.token;

    const headphones = await apiRequest('/api/products?search=Headphones');
    const product = headphones.data.products[0];
    const stockBefore = product.stock;
    await apiRequest('/api/cart', {
      method: 'POST',
      token: secondCustomerToken,
      body: { productId: product.id, quantity: 1 },
    });
    const order = await apiRequest('/api/orders', {
      method: 'POST',
      token: secondCustomerToken,
      body: {
        customerName: 'Mira Patel',
        shippingAddress: '15 Residency Road',
        city: 'Bengaluru',
        postalCode: '560025',
        phone: '+91 98765 43210',
        billingAddress: '8 Lake View Road',
        billingCity: 'Mysuru',
        billingPostalCode: '570001',
      },
    });
    assert.equal(order.status, 201);
    assert.equal(order.data.order.total_amount, product.price);
    assert.equal(order.data.order.billing_address, '8 Lake View Road');
    assert.equal(order.data.order.billing_city, 'Mysuru');

    const forbiddenCancel = await apiRequest(`/api/orders/${order.data.order.id}/cancel`, {
      method: 'PATCH',
      token: customerToken,
    });
    assert.equal(forbiddenCancel.status, 403);
    const forbiddenDetail = await apiRequest(`/api/orders/${order.data.order.id}`, {
      token: customerToken,
    });
    assert.equal(forbiddenDetail.status, 403);

    const cancelled = await apiRequest(`/api/orders/${order.data.order.id}/cancel`, {
      method: 'PATCH',
      token: secondCustomerToken,
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.order.status, 'cancelled');

    const restoredProduct = await apiRequest(`/api/products/${product.id}`);
    assert.equal(restoredProduct.data.product.stock, stockBefore);

    const repeatedCancel = await apiRequest(`/api/orders/${order.data.order.id}/cancel`, {
      method: 'PATCH',
      token: secondCustomerToken,
    });
    assert.equal(repeatedCancel.status, 409);
  });
});
