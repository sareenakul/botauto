const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      zipCode TEXT,
      role TEXT DEFAULT 'customer',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Categories table
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      imageUrl TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Products table
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price DECIMAL(10,2) NOT NULL,
      stock INTEGER DEFAULT 0,
      categoryId INTEGER,
      imageUrl TEXT,
      partNumber TEXT,
      brand TEXT,
      model TEXT,
      year TEXT,
      condition TEXT DEFAULT 'new',
      weight DECIMAL(8,2),
      dimensions TEXT,
      isActive BOOLEAN DEFAULT 1,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (categoryId) REFERENCES categories (id)
    )
  `);

  // Cart table
  db.run(`
    CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      productId INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users (id),
      FOREIGN KEY (productId) REFERENCES products (id)
    )
  `);

  // Orders table
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      totalAmount DECIMAL(10,2) NOT NULL,
      status TEXT DEFAULT 'pending',
      shippingAddress TEXT NOT NULL,
      billingAddress TEXT,
      paymentMethod TEXT,
      paymentStatus TEXT DEFAULT 'pending',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users (id)
    )
  `);

  // Order items table
  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orderId INTEGER NOT NULL,
      productId INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      FOREIGN KEY (orderId) REFERENCES orders (id),
      FOREIGN KEY (productId) REFERENCES products (id)
    )
  `);

  // Insert sample categories
  db.run(`
    INSERT OR IGNORE INTO categories (name, description) VALUES
    ('Engine Parts', 'Engine components and accessories'),
    ('Brake System', 'Brake pads, rotors, calipers, and related parts'),
    ('Suspension', 'Shocks, struts, springs, and suspension components'),
    ('Transmission', 'Transmission parts and accessories'),
    ('Electrical', 'Batteries, alternators, starters, and electrical components'),
    ('Exhaust System', 'Mufflers, pipes, and exhaust components'),
    ('Body Parts', 'Bumpers, fenders, doors, and body panels'),
    ('Interior', 'Seats, dashboards, and interior accessories')
  `);

  // Insert sample products
  db.run(`
    INSERT OR IGNORE INTO products (name, description, price, stock, categoryId, partNumber, brand, model, year, imageUrl) VALUES
    ('Heavy Duty Brake Pads', 'Premium brake pads for heavy duty trucks', 89.99, 50, 2, 'BP-HD-001', 'TruckPro', 'Universal', '2020-2024', '/images/brake-pads.jpg'),
    ('Air Filter', 'High-performance air filter for diesel engines', 45.99, 100, 1, 'AF-D-002', 'FleetMax', 'Universal', '2018-2024', '/images/air-filter.jpg'),
    ('Shock Absorber', 'Heavy duty shock absorber for commercial vehicles', 125.99, 30, 3, 'SA-HD-003', 'RidePro', 'Universal', '2019-2024', '/images/shock-absorber.jpg'),
    ('Transmission Filter', 'Automatic transmission filter kit', 35.99, 75, 4, 'TF-AT-004', 'TransMax', 'Universal', '2020-2024', '/images/trans-filter.jpg'),
    ('Battery 12V', 'Heavy duty 12V battery for commercial trucks', 189.99, 25, 5, 'BAT-12V-005', 'PowerMax', 'Universal', '2021-2024', '/images/battery.jpg'),
    ('Muffler Assembly', 'Stainless steel muffler for heavy duty trucks', 299.99, 15, 6, 'MUFF-SS-006', 'ExhaustPro', 'Universal', '2020-2024', '/images/muffler.jpg'),
    ('Front Bumper', 'Heavy duty steel front bumper', 459.99, 10, 7, 'FB-HD-007', 'BodyGuard', 'Universal', '2019-2024', '/images/bumper.jpg'),
    ('Driver Seat', 'Comfortable driver seat with lumbar support', 399.99, 8, 8, 'DS-C-008', 'ComfortMax', 'Universal', '2020-2024', '/images/driver-seat.jpg')
  `);
});

module.exports = db;
