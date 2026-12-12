// SQLite access using Node's built-in node:sqlite (Node 22.13+). No npm packages needed.
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DB_FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'shopease.db');
if (DB_FILE !== ':memory:') fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 32);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

function createSchema() {
  db.exec(`
    DROP TABLE IF EXISTS users;
    DROP TABLE IF EXISTS products;
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      last_failed_at TEXT,
      locked_until TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      stock INTEGER NOT NULL,
      category TEXT NOT NULL,
      image TEXT,
      deleted_at TEXT
    );
  `);
}

// name, price (cents), stock, category, image (emoji label; null = missing image)
const PRODUCTS = [
  ['Classic White T-Shirt', 1299, 50, 'Clothing', '👕'],
  ['Slim Fit Jeans', 3999, 35, 'Clothing', '👖'],
  ['Running Shoes', 7999, 20, 'Footwear', '👟'],
  ['Leather Wallet', 2499, 40, 'Accessories', '👛'],
  ['Canvas Backpack', 4999, 15, 'Accessories', '🎒'],
  ['Wireless Earbuds', 5999, 25, 'Electronics', '🎧'],
  ['Bluetooth Speaker', 3499, 3, 'Electronics', '🔊'],          // low stock
  ['Smart Watch', 14999, 10, 'Electronics', '⌚'],
  ['USB-C Charger', 1499, 100, 'Electronics', '🔌'],
  ['Phone Case', 799, 200, 'Accessories', '📱'],
  ['Sticker Pack', 99, 500, 'Accessories', '⭐'],                // lowest price
  ['Designer Handbag Limited Edition', 99999, 2, 'Accessories', '👜'], // highest price, low stock
  ['Vintage Denim Jacket', 6499, 0, 'Clothing', '🧥'],          // out of stock
  ['Noise Cancelling Headphones', 19999, 0, 'Electronics', '🎧'], // out of stock
  ['Gaming Mouse', 4599, 0, 'Electronics', '🖱️'],               // out of stock
  ['Yoga Mat', 2999, 0, 'Sports', '🧘'],                        // out of stock
  ['Ultra Premium Extra Long Lasting Waterproof Hiking Boots With Thermal Lining', 12999, 12, 'Footwear', '🥾'], // long name
  ['Mystery Gift Box', 1999, 30, 'Gifts', null],                // missing image
  ['Stainless Steel Water Bottle', 1899, 60, 'Sports', '🥤'],
  ['Desk Lamp', 2799, 18, 'Home', '💡'],
  ['Ceramic Coffee Mug', 999, 80, 'Home', '☕'],
  ['Scented Candle', 1599, 45, 'Home', '🕯️'],
  ['Notebook A5', 599, 150, 'Stationery', '📓'],
  ['Gel Pen Set', 899, 120, 'Stationery', '🖊️'],
  ['Sunglasses', 3299, 22, 'Accessories', '🕶️'],
  ['Baseball Cap', 1499, 55, 'Clothing', '🧢'],
  ['Winter Gloves', 1799, 4, 'Clothing', '🧤'],                 // low stock
  ['Fitness Tracker', 4999, 16, 'Electronics', '📟'],
  ['Travel Pillow', 1399, 38, 'Travel', '💤'],
  ['Umbrella', 1699, 42, 'Travel', '☂️']
];

const SEED_USERS = [
  { email: 'customer@shopease.test', password: 'Customer1pass', role: 'customer' },
  { email: 'admin@shopease.test', password: 'Admin1234pass', role: 'admin' },
  { email: 'locked@shopease.test', password: 'Locked1234pass', role: 'customer', locked: true }
];

function createUser({ email, password, role = 'customer', locked = false }) {
  const normalized = String(email).trim().toLowerCase();
  const lockedUntil = locked ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
  const res = db.prepare(
    'INSERT INTO users (email, password_hash, role, failed_attempts, locked_until) VALUES (?, ?, ?, ?, ?)'
  ).run(normalized, hashPassword(password), role, locked ? 5 : 0, lockedUntil);
  return { id: Number(res.lastInsertRowid), email: normalized, role, locked };
}

function seed() {
  const ins = db.prepare('INSERT INTO products (name, description, price_cents, stock, category, image) VALUES (?, ?, ?, ?, ?, ?)');
  for (const [name, price, stock, category, image] of PRODUCTS) {
    ins.run(name, `${name} - ShopEase quality guaranteed.`, price, stock, category, image);
  }
  for (const u of SEED_USERS) createUser(u);
}

function resetDb() { createSchema(); seed(); }

function listProducts() {
  return db.prepare('SELECT id, name, description, price_cents, stock, category, image FROM products WHERE deleted_at IS NULL ORDER BY id').all()
    .map(p => ({ id: p.id, name: p.name, description: p.description, priceCents: p.price_cents, stock: p.stock, inStock: p.stock > 0, category: p.category, image: p.image }));
}

resetDb();
module.exports = { resetDb, createUser, listProducts, SEED_USERS };
