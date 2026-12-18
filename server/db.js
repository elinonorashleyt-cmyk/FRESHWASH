import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const configuredPath = process.env.DATABASE_FILE || './data/freshwash.sqlite';
const databasePath = path.resolve(here, '..', configuredPath.replace(/^\.\//, '').replace(/^\.\.\//, '../'));
fs.mkdirSync(path.dirname(databasePath), { recursive: true });

export const db = new DatabaseSync(databasePath);
db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin','rider')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tracking_number TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL,
    service_id TEXT NOT NULL,
    service_name TEXT NOT NULL,
    weight REAL NOT NULL CHECK(weight > 0 AND weight <= 100),
    unit_price REAL NOT NULL CHECK(unit_price >= 0),
    service_total REAL NOT NULL CHECK(service_total >= 0),
    dropoff_method TEXT NOT NULL CHECK(dropoff_method IN ('Bring to Shop','Request Pickup')),
    pickup_fee REAL NOT NULL DEFAULT 0 CHECK(pickup_fee IN (0,20)),
    pickup_address TEXT,
    preferred_date TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    notes TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Received' CHECK(status IN ('Received','Processing','Ready for Pickup','Completed','Cancelled')),
    payment_method TEXT NOT NULL DEFAULT 'Pay at Shop',
    payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK(payment_status IN ('Unpaid','Paid')),
    rider_id INTEGER,
    delivery_status TEXT NOT NULL DEFAULT 'Not Assigned' CHECK(delivery_status IN ('Not Assigned','Assigned','Picked Up','On the Way','Delivered')),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
  CREATE TABLE IF NOT EXISTS inventory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, quantity REAL NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'pcs', low_stock_at REAL NOT NULL DEFAULT 5,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL,
    amount REAL NOT NULL CHECK(amount > 0), expense_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT, actor_name TEXT NOT NULL, actor_role TEXT NOT NULL,
    action TEXT NOT NULL, details TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Upgrade databases created by earlier FreshWash versions.
const userSchema = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'").get()?.sql || '';
if (!userSchema.includes("'rider'")) {
  db.exec(`PRAGMA foreign_keys=OFF;
    BEGIN;
    CREATE TABLE users_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin','rider')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    INSERT INTO users_new SELECT id,full_name,username,password_hash,role,created_at,updated_at FROM users;
    DROP TABLE users;
    ALTER TABLE users_new RENAME TO users;
    COMMIT;
    PRAGMA foreign_keys=ON;`);
}
const orderColumns = db.prepare('PRAGMA table_info(orders)').all().map(c => c.name);
if (!orderColumns.includes('rider_id')) db.exec('ALTER TABLE orders ADD COLUMN rider_id INTEGER');
if (!orderColumns.includes('delivery_status')) db.exec("ALTER TABLE orders ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'Not Assigned'");
db.exec('CREATE INDEX IF NOT EXISTS idx_orders_rider_id ON orders(rider_id)');

export const services = [
  { id: 'wash', name: 'Wash', price: 30, description: 'A thorough wash for everyday laundry.', image: 'images/wash.jpg' },
  { id: 'dry', name: 'Dry', price: 25, description: 'Careful drying for freshly washed clothes.', image: 'images/dry.jpg' },
  { id: 'fold', name: 'Fold', price: 15, description: 'Neatly folded and ready-to-store clothes.', image: 'images/fold.jpg' },
  { id: 'wash-dry-fold', name: 'Wash, Dry & Fold', price: 50, description: 'Complete laundry care from start to finish.', image: 'images/wash-dry-fold.jpg' }
];
