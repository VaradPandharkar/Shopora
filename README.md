# Shopora Full-Stack E-Commerce Web Application

A complete full-stack e-commerce web application built with **React + Vite**, **Node.js + Express**, and **SQLite (`node:sqlite`)**.

## Project Structure

```text
├── package.json              # Root scripts for running, building, seeding, and testing
├── backend/
│   ├── src/
│   │   ├── app.js            # Express app configuration and middleware
│   │   ├── server.js         # HTTP server entry point
│   │   ├── config.js         # Environment configuration
│   │   ├── db/               # SQLite connection, relational schema, and idempotent seed
│   │   ├── middleware/       # JWT auth, admin role check, and error handling
│   │   ├── validators/       # Request payload validation
│   │   ├── controllers/      # Auth, products, cart, and order handlers
│   │   └── routes/           # REST API route definitions
│   └── tests/
│       └── api.test.js       # Integration test suite
└── frontend/
    ├── public/images/        # Local product and campaign photography
    └── src/
        ├── api/              # API fetch client with JWT support
        ├── context/          # AuthContext and DB-backed CartContext
        ├── components/       # Navbar, ProductCard, ProtectedRoute, Alert
        ├── pages/            # Catalog, Product Detail, Login, Register, Cart, Checkout, Orders, Admin
        └── styles/           # Responsive CSS design system
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Run in development mode (API + Vite frontend):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

3. **Build for production and run single server:**
   ```bash
   npm run build
   npm start
   ```

4. **Run automated backend integration tests:**
   ```bash
   npm test
   ```

- **15 Seeded INR Products**: Local studio and lifestyle photography with multi-image galleries, MRP discount pricing, and collection sections (`Featured`, `New Arrival`, `Popular`).
- **Indian Rupee (INR) Formatting**: All prices, carts, checkouts, and admin revenue totals formatted in `₹` (`en-IN`).
- **Customer accounts**: Registration, login, profile editing, cart and order history, with eligible order cancellation.
- **Admin tools**: Product and inventory management, order processing, and registered-user directory.
- **Categories**: Derived from product records; add or change categories through the existing product editor without a separate category table.

## Default Admin Account

For local development, the database seeds an administrator account on first run (override via `ADMIN_EMAIL` / `ADMIN_PASSWORD` environment variables):
- **Email:** `admin@shopora.com`
- **Password:** `Admin123!`

For production, set `JWT_SECRET` to a secret of at least 32 characters and set `ADMIN_PASSWORD` to a unique password of at least 12 characters. The server and seed command refuse to run in production without these values. Use a fresh `DB_PATH` for production; seeding deliberately does not reset existing admin accounts.

Checkout supports a separate billing address; older order records are migrated additively and use the shipping address as their billing address.

## Core REST API Endpoints

- `POST /api/auth/register` — Register customer account
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user
- `PUT /api/auth/me` — Update current user's name and email
- `GET /api/users` — Admin: list registered users (without password data)
- `GET /api/products` — List, search, filter, and sort products
- `GET /api/products/:id` — Get single product details
- `POST /api/products` — Admin: create product
- `PUT /api/products/:id` — Admin: update product
- `DELETE /api/products/:id` — Admin: delete product
- `GET /api/cart` — Get authenticated user's cart
- `POST /api/cart` — Add product to cart
- `PUT /api/cart/:productId` — Update cart item quantity
- `DELETE /api/cart/:productId` — Remove item from cart
- `DELETE /api/cart` — Clear cart
- `POST /api/orders` — Place order from cart (transactional stock deduction)
- `GET /api/orders/my` — Get authenticated user's orders
- `GET /api/orders` — Admin: list all customer orders
- `GET /api/orders/:id` — Get order details (owner or admin)
- `PATCH /api/orders/:id/cancel` — Cancel an eligible owned order and restore stock
- `PATCH /api/orders/:id/status` — Admin: update order status
