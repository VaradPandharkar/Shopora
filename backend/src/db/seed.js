import bcrypt from 'bcryptjs';
import { config } from '../config.js';

const INITIAL_PRODUCTS = [
  {
    name: 'Heavyweight Crewneck Cotton T-Shirt',
    description:
      'Crafted from 240gsm combed organic cotton, this tailored charcoal crewneck t-shirt offers breathable all-day comfort, reinforced collar ribbing, and a clean everyday silhouette.',
    price: 1299,
    original_price: 1799,
    category: "Men's Apparel",
    stock: 28,
    image_url: '/images/tshirt-men-1.jpg',
    images: ['/images/tshirt-men-1.jpg', '/images/tshirt-men-2.jpg', '/images/tshirt-olive.jpg'],
    collection_tag: 'Popular',
  },
  {
    name: 'Relaxed Linen-Blend Crewneck Tee',
    description:
      'Airy sage-olive linen and cotton blend tee cut in an effortless relaxed drape. Softly garment-washed for lived-in comfort and warm-weather layering.',
    price: 1499,
    original_price: 1999,
    category: "Women's Apparel",
    stock: 24,
    image_url: '/images/tshirt-women-1.jpg',
    images: ['/images/tshirt-women-1.jpg'],
    collection_tag: 'New Arrival',
  },
  {
    name: 'Sherpa-Collar Washed Denim Jacket',
    description:
      'Heritage washed indigo denim jacket lined with a plush shearling collar, brushed metal snap closures, and structured chest flap pockets for crisp layering.',
    price: 4999,
    original_price: 6499,
    category: 'Outerwear',
    stock: 14,
    image_url: '/images/jacket-model.jpg',
    images: ['/images/jacket-model.jpg', '/images/jacket-alt.jpg'],
    collection_tag: 'Featured',
  },
  {
    name: 'Tailored Selvedge Denim Trucker Jacket',
    description:
      'Deep-indigo 13oz raw selvedge denim trucker jacket finished with contrast tobacco stitching, antique copper shanks, and dual welt handwarmer pockets.',
    price: 4499,
    original_price: 5799,
    category: 'Outerwear',
    stock: 16,
    image_url: '/images/jacket-studio.jpg',
    images: ['/images/jacket-studio.jpg'],
    collection_tag: 'New Arrival',
  },
  {
    name: 'Classic Slim-Fit Selvedge Jeans',
    description:
      'Five-pocket slim-tapered jeans woven from stretch indigo denim for effortless movement, structured recovery, and versatile day-to-night styling.',
    price: 3299,
    original_price: 4299,
    category: 'Bottomwear',
    stock: 30,
    image_url: '/images/jeans-1.jpg',
    images: ['/images/jeans-1.jpg'],
    collection_tag: 'Popular',
  },
  {
    name: 'Straight-Fit Tailored Chino Trousers',
    description:
      'Clean slate-navy cotton twill chino trousers tailored with a mid-rise straight leg, corozo button closure, and crisp pressed finish.',
    price: 2799,
    original_price: null,
    category: 'Bottomwear',
    stock: 22,
    image_url: '/images/trousers-1.jpg',
    images: ['/images/trousers-1.jpg'],
    collection_tag: 'New Arrival',
  },
  {
    name: 'Organic Cotton Pullover Sweatshirt',
    description:
      'Soft brushed French terry crewneck sweatshirt in crisp optic white, featuring dropped shoulders and ribbed cuffs for elevated off-duty comfort.',
    price: 2499,
    original_price: 3199,
    category: "Women's Apparel",
    stock: 19,
    image_url: '/images/sweater-1.jpg',
    images: ['/images/sweater-1.jpg'],
    collection_tag: 'Popular',
  },
  {
    name: 'Handcrafted Minimalist Leather Sneakers',
    description:
      'Low-top court sneakers handmade from supple full-grain off-white leather with a warm suede heel tab, cushioned footbed, and stitched rubber cupsole.',
    price: 5499,
    original_price: 6999,
    category: 'Footwear',
    stock: 18,
    image_url: '/images/sneakers-1.jpg',
    images: ['/images/sneakers-1.jpg', '/images/sneakers-white-2.jpg'],
    collection_tag: 'Featured',
  },
  {
    name: 'Suede & Canvas Low-Top Sneakers',
    description:
      'Street-ready burgundy canvas and suede low-top trainers built with vulcanized white rubber outsoles and padded collars for everyday traction.',
    price: 3999,
    original_price: 4999,
    category: 'Footwear',
    stock: 20,
    image_url: '/images/sneakers-2.jpg',
    images: ['/images/sneakers-2.jpg', '/images/sneakers-street.jpg'],
    collection_tag: 'Popular',
  },
  {
    name: 'Polarized Metal-Frame Sunglasses',
    description:
      'Lightweight brushed-gold wire frame sunglasses fitted with UV400 polarized tinted lenses and sculpted nose pads for glare-free clarity.',
    price: 2499,
    original_price: 3499,
    category: 'Accessories',
    stock: 35,
    image_url: '/images/sunglasses-1.jpg',
    images: ['/images/sunglasses-1.jpg', '/images/sunglasses-2.jpg'],
    collection_tag: 'Popular',
  },
  {
    name: 'Full-Grain Leather Weekender Backpack',
    description:
      'Artisanal cognac-brown leather backpack featuring a padded 16-inch laptop compartment, front zip organizer, and solid brass hardware.',
    price: 6999,
    original_price: 8999,
    category: 'Accessories',
    stock: 12,
    image_url: '/images/backpack-1.jpg',
    images: ['/images/backpack-1.jpg', '/images/backpack-2.jpg'],
    collection_tag: 'Featured',
  },
  {
    name: 'Studio Wireless ANC Headphones',
    description:
      'Over-ear studio headphones engineered with adaptive active noise cancellation, anodized aluminum yokes, memory-foam ear cushions, and 38-hour battery life.',
    price: 12999,
    original_price: 15999,
    category: 'Electronics',
    stock: 15,
    image_url: '/images/headphones-1.jpg',
    images: ['/images/headphones-1.jpg', '/images/headphones-2.jpg'],
    collection_tag: 'Featured',
  },
  {
    name: 'Minimalist Matte Smartwatch',
    description:
      'Clean monolithic wearable with an AMOLED display, matte fluoroelastomer strap, 10-day battery endurance, and everyday activity tracking.',
    price: 8499,
    original_price: 10999,
    category: 'Electronics',
    stock: 21,
    image_url: '/images/watch-1.jpg',
    images: ['/images/watch-1.jpg'],
    collection_tag: 'New Arrival',
  },
  {
    name: 'Artisanal Stoneware Pour-Over Coffee Set',
    description:
      'Hand-glazed speckled stoneware dripper and matching ceramic server crafted for even thermal retention and clean, aromatic pour-over brewing.',
    price: 2199,
    original_price: 2799,
    category: 'Home & Lifestyle',
    stock: 26,
    image_url: '/images/coffee-set-1.jpg',
    images: ['/images/coffee-set-1.jpg'],
    collection_tag: 'New Arrival',
  },
  {
    name: 'Architectural Matte Task Lamp',
    description:
      'Modern powder-coated steel desk and studio lamp with an articulated swivel shade, warm diffused illumination, and weighted minimalist base.',
    price: 3499,
    original_price: null,
    category: 'Home & Lifestyle',
    stock: 17,
    image_url: '/images/lamp-1.jpg',
    images: ['/images/lamp-1.jpg'],
    collection_tag: 'Featured',
  },
];

/**
 * Seeds the database with a default admin user and initial products if missing.
 * Idempotent so it can safely run on server startup.
 * @param {import('node:sqlite').DatabaseSync} db
 */
export function seedDatabase(db) {
  const existingAdmin = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(config.adminEmail.toLowerCase());

  if (!existingAdmin) {
    const passwordHash = bcrypt.hashSync(config.adminPassword, 10);
    db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run(config.adminName, config.adminEmail.toLowerCase(), passwordHash, 'admin');
  }

  const productCountRow = db.prepare('SELECT COUNT(*) AS count FROM products').get();
  if (productCountRow.count === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (
        name, description, price, original_price, category, stock, image_url, images, collection_tag
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN');
    try {
      for (const item of INITIAL_PRODUCTS) {
        insertProduct.run(
          item.name,
          item.description,
          item.price,
          item.original_price,
          item.category,
          item.stock,
          item.image_url,
          JSON.stringify(item.images),
          item.collection_tag
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}
