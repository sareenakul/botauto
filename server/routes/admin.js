const express = require('express');
const db = require('../config/database');

const router = express.Router();

// Middleware to authenticate JWT token and check admin role
function authenticateAdmin(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  const jwt = require('jsonwebtoken');
  jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret', (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    req.user = user;
    next();
  });
}

// Get dashboard stats
router.get('/dashboard', authenticateAdmin, (req, res) => {
  const queries = [
    'SELECT COUNT(*) as totalProducts FROM products WHERE isActive = 1',
    'SELECT COUNT(*) as totalOrders FROM orders',
    'SELECT COUNT(*) as totalUsers FROM users WHERE role = "customer"',
    'SELECT SUM(totalAmount) as totalRevenue FROM orders WHERE status = "completed"',
    'SELECT COUNT(*) as pendingOrders FROM orders WHERE status = "pending"',
    'SELECT COUNT(*) as lowStock FROM products WHERE stock < 10 AND isActive = 1'
  ];

  const stats = {};
  let completedQueries = 0;

  queries.forEach((query, index) => {
    db.get(query, (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      const keys = ['totalProducts', 'totalOrders', 'totalUsers', 'totalRevenue', 'pendingOrders', 'lowStock'];
      stats[keys[index]] = result[keys[index]] || 0;

      completedQueries++;
      if (completedQueries === queries.length) {
        res.json(stats);
      }
    });
  });
});

// Get all products (admin view)
router.get('/products', authenticateAdmin, (req, res) => {
  const { page = 1, limit = 10, search, category, status } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT p.*, c.name as categoryName 
    FROM products p 
    LEFT JOIN categories c ON p.categoryId = c.id 
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    query += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR p.partNumber LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (category) {
    query += ' AND p.categoryId = ?';
    params.push(category);
  }

  if (status === 'active') {
    query += ' AND p.isActive = 1';
  } else if (status === 'inactive') {
    query += ' AND p.isActive = 0';
  }

  query += ' ORDER BY p.createdAt DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  db.all(query, params, (err, products) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM products WHERE 1=1';
    const countParams = [];

    if (search) {
      countQuery += ' AND (name LIKE ? OR description LIKE ? OR brand LIKE ? OR partNumber LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (category) {
      countQuery += ' AND categoryId = ?';
      countParams.push(category);
    }

    if (status === 'active') {
      countQuery += ' AND isActive = 1';
    } else if (status === 'inactive') {
      countQuery += ' AND isActive = 0';
    }

    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        products,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

// Create new product
router.post('/products', authenticateAdmin, (req, res) => {
  const {
    name, description, price, stock, categoryId, partNumber, brand, model, year,
    condition, weight, dimensions, imageUrl
  } = req.body;

  if (!name || !price || !categoryId) {
    return res.status(400).json({ message: 'Name, price, and category are required' });
  }

  const query = `
    INSERT INTO products (name, description, price, stock, categoryId, partNumber, brand, model, year, condition, weight, dimensions, imageUrl)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(query, [
    name, description, price, stock, categoryId, partNumber, brand, model, year,
    condition || 'new', weight, dimensions, imageUrl
  ], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Error creating product' });
    }

    res.status(201).json({
      message: 'Product created successfully',
      productId: this.lastID
    });
  });
});

// Update product
router.put('/products/:id', authenticateAdmin, (req, res) => {
  const productId = req.params.id;
  const {
    name, description, price, stock, categoryId, partNumber, brand, model, year,
    condition, weight, dimensions, imageUrl, isActive
  } = req.body;

  const query = `
    UPDATE products 
    SET name = ?, description = ?, price = ?, stock = ?, categoryId = ?, partNumber = ?, 
        brand = ?, model = ?, year = ?, condition = ?, weight = ?, dimensions = ?, 
        imageUrl = ?, isActive = ?
    WHERE id = ?
  `;

  db.run(query, [
    name, description, price, stock, categoryId, partNumber, brand, model, year,
    condition, weight, dimensions, imageUrl, isActive, productId
  ], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Error updating product' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product updated successfully' });
  });
});

// Delete product
router.delete('/products/:id', authenticateAdmin, (req, res) => {
  const productId = req.params.id;

  db.run('UPDATE products SET isActive = 0 WHERE id = ?', [productId], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Error deleting product' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product deleted successfully' });
  });
});

// Get all orders
router.get('/orders', authenticateAdmin, (req, res) => {
  const { page = 1, limit = 10, status, paymentStatus } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT o.*, u.firstName, u.lastName, u.email
    FROM orders o
    JOIN users u ON o.userId = u.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ' AND o.status = ?';
    params.push(status);
  }

  if (paymentStatus) {
    query += ' AND o.paymentStatus = ?';
    params.push(paymentStatus);
  }

  query += ' ORDER BY o.createdAt DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  db.all(query, params, (err, orders) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM orders WHERE 1=1';
    const countParams = [];

    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    if (paymentStatus) {
      countQuery += ' AND paymentStatus = ?';
      countParams.push(paymentStatus);
    }

    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

// Get all users
router.get('/users', authenticateAdmin, (req, res) => {
  const { page = 1, limit = 10, role } = req.query;
  const offset = (page - 1) * limit;

  let query = 'SELECT id, email, firstName, lastName, phone, city, state, role, createdAt FROM users WHERE 1=1';
  const params = [];

  if (role) {
    query += ' AND role = ?';
    params.push(role);
  }

  query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  db.all(query, params, (err, users) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
    const countParams = [];

    if (role) {
      countQuery += ' AND role = ?';
      countParams.push(role);
    }

    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: countResult.total,
          pages: Math.ceil(countResult.total / limit)
        }
      });
    });
  });
});

module.exports = router;
