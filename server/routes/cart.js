const express = require('express');
const db = require('../config/database');

const router = express.Router();

// Middleware to authenticate JWT token
function authenticateToken(req, res, next) {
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
    req.user = user;
    next();
  });
}

// Get user's cart
router.get('/', authenticateToken, (req, res) => {
  const userId = req.user.userId;

  const query = `
    SELECT c.*, p.name, p.price, p.imageUrl, p.stock, p.brand, p.partNumber
    FROM cart c
    JOIN products p ON c.productId = p.id
    WHERE c.userId = ? AND p.isActive = 1
    ORDER BY c.createdAt DESC
  `;

  db.all(query, [userId], (err, cartItems) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    // Calculate totals
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    res.json({
      items: cartItems,
      totalItems,
      totalAmount: parseFloat(totalAmount.toFixed(2))
    });
  });
});

// Add item to cart
router.post('/add', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { productId, quantity = 1 } = req.body;

  if (!productId || quantity < 1) {
    return res.status(400).json({ message: 'Product ID and valid quantity required' });
  }

  // Check if product exists and is active
  db.get('SELECT id, stock FROM products WHERE id = ? AND isActive = 1', [productId], (err, product) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.stock < quantity) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    // Check if item already exists in cart
    db.get('SELECT id, quantity FROM cart WHERE userId = ? AND productId = ?', [userId, productId], (err, existingItem) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (existingItem) {
        // Update existing item
        const newQuantity = existingItem.quantity + quantity;
        
        if (newQuantity > product.stock) {
          return res.status(400).json({ message: 'Insufficient stock for requested quantity' });
        }

        db.run('UPDATE cart SET quantity = ? WHERE id = ?', [newQuantity, existingItem.id], function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error updating cart' });
          }
          res.json({ message: 'Cart updated successfully' });
        });
      } else {
        // Add new item to cart
        db.run('INSERT INTO cart (userId, productId, quantity) VALUES (?, ?, ?)', [userId, productId, quantity], function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error adding to cart' });
          }
          res.json({ message: 'Item added to cart successfully' });
        });
      }
    });
  });
});

// Update cart item quantity
router.put('/update', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { productId, quantity } = req.body;

  if (!productId || quantity < 0) {
    return res.status(400).json({ message: 'Product ID and valid quantity required' });
  }

  if (quantity === 0) {
    // Remove item from cart
    db.run('DELETE FROM cart WHERE userId = ? AND productId = ?', [userId, productId], function(err) {
      if (err) {
        return res.status(500).json({ message: 'Error removing from cart' });
      }
      res.json({ message: 'Item removed from cart' });
    });
  } else {
    // Check stock availability
    db.get('SELECT stock FROM products WHERE id = ? AND isActive = 1', [productId], (err, product) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      if (product.stock < quantity) {
        return res.status(400).json({ message: 'Insufficient stock' });
      }

      // Update quantity
      db.run('UPDATE cart SET quantity = ? WHERE userId = ? AND productId = ?', [quantity, userId, productId], function(err) {
        if (err) {
          return res.status(500).json({ message: 'Error updating cart' });
        }

        if (this.changes === 0) {
          return res.status(404).json({ message: 'Item not found in cart' });
        }

        res.json({ message: 'Cart updated successfully' });
      });
    });
  }
});

// Remove item from cart
router.delete('/remove/:productId', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const productId = req.params.productId;

  db.run('DELETE FROM cart WHERE userId = ? AND productId = ?', [userId, productId], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (this.changes === 0) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    res.json({ message: 'Item removed from cart' });
  });
});

// Clear entire cart
router.delete('/clear', authenticateToken, (req, res) => {
  const userId = req.user.userId;

  db.run('DELETE FROM cart WHERE userId = ?', [userId], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    res.json({ message: 'Cart cleared successfully' });
  });
});

module.exports = router;
