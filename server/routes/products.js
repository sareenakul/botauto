const express = require('express');
const db = require('../config/database');

const router = express.Router();

// Get all products with optional filtering
router.get('/', (req, res) => {
  const { category, search, minPrice, maxPrice, brand, sortBy = 'name', sortOrder = 'ASC' } = req.query;
  
  let query = `
    SELECT p.*, c.name as categoryName 
    FROM products p 
    LEFT JOIN categories c ON p.categoryId = c.id 
    WHERE p.isActive = 1
  `;
  const params = [];

  // Add filters
  if (category) {
    query += ' AND p.categoryId = ?';
    params.push(category);
  }

  if (search) {
    query += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR p.partNumber LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (minPrice) {
    query += ' AND p.price >= ?';
    params.push(minPrice);
  }

  if (maxPrice) {
    query += ' AND p.price <= ?';
    params.push(maxPrice);
  }

  if (brand) {
    query += ' AND p.brand = ?';
    params.push(brand);
  }

  // Add sorting
  const validSortFields = ['name', 'price', 'createdAt', 'brand'];
  const validSortOrders = ['ASC', 'DESC'];
  
  if (validSortFields.includes(sortBy) && validSortOrders.includes(sortOrder.toUpperCase())) {
    query += ` ORDER BY p.${sortBy} ${sortOrder.toUpperCase()}`;
  } else {
    query += ' ORDER BY p.name ASC';
  }

  db.all(query, params, (err, products) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(products);
  });
});

// Get product by ID
router.get('/:id', (req, res) => {
  const productId = req.params.id;

  db.get(
    'SELECT p.*, c.name as categoryName FROM products p LEFT JOIN categories c ON p.categoryId = c.id WHERE p.id = ? AND p.isActive = 1',
    [productId],
    (err, product) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      res.json(product);
    }
  );
});

// Get all categories
router.get('/categories/all', (req, res) => {
  db.all('SELECT * FROM categories ORDER BY name', (err, categories) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(categories);
  });
});

// Get brands
router.get('/brands/all', (req, res) => {
  db.all('SELECT DISTINCT brand FROM products WHERE brand IS NOT NULL AND brand != "" ORDER BY brand', (err, brands) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }
    res.json(brands.map(b => b.brand));
  });
});

// Get related products
router.get('/:id/related', (req, res) => {
  const productId = req.params.id;
  const limit = parseInt(req.query.limit) || 4;

  // First get the product to find its category
  db.get('SELECT categoryId FROM products WHERE id = ?', [productId], (err, product) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Get related products from the same category
    db.all(
      'SELECT * FROM products WHERE categoryId = ? AND id != ? AND isActive = 1 ORDER BY RANDOM() LIMIT ?',
      [product.categoryId, productId, limit],
      (err, relatedProducts) => {
        if (err) {
          return res.status(500).json({ message: 'Database error' });
        }
        res.json(relatedProducts);
      }
    );
  });
});

module.exports = router;
