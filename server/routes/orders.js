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

// Create new order
router.post('/', authenticateToken, async (req, res) => {
  const userId = req.user.userId;
  const { shippingAddress, billingAddress, paymentMethod } = req.body;

  if (!shippingAddress) {
    return res.status(400).json({ message: 'Shipping address is required' });
  }

  try {
    // Get cart items
    const cartQuery = `
      SELECT c.*, p.name, p.price, p.stock
      FROM cart c
      JOIN products p ON c.productId = p.id
      WHERE c.userId = ? AND p.isActive = 1
    `;

    db.all(cartQuery, [userId], (err, cartItems) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      if (cartItems.length === 0) {
        return res.status(400).json({ message: 'Cart is empty' });
      }

      // Check stock availability
      for (const item of cartItems) {
        if (item.stock < item.quantity) {
          return res.status(400).json({ 
            message: `Insufficient stock for ${item.name}. Available: ${item.stock}, Requested: ${item.quantity}` 
          });
        }
      }

      // Calculate total amount
      const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      // Create order
      const orderQuery = `
        INSERT INTO orders (userId, totalAmount, shippingAddress, billingAddress, paymentMethod, status, paymentStatus)
        VALUES (?, ?, ?, ?, ?, 'pending', 'pending')
      `;

      db.run(orderQuery, [userId, totalAmount, shippingAddress, billingAddress || shippingAddress, paymentMethod], function(err) {
        if (err) {
          return res.status(500).json({ message: 'Error creating order' });
        }

        const orderId = this.lastID;

        // Create order items
        const orderItemsQuery = 'INSERT INTO order_items (orderId, productId, quantity, price) VALUES (?, ?, ?, ?)';
        
        let completedItems = 0;
        let hasError = false;

        cartItems.forEach((item) => {
          db.run(orderItemsQuery, [orderId, item.productId, item.quantity, item.price], (err) => {
            if (err && !hasError) {
              hasError = true;
              return res.status(500).json({ message: 'Error creating order items' });
            }

            completedItems++;
            if (completedItems === cartItems.length && !hasError) {
              // Update product stock
              let stockUpdated = 0;
              cartItems.forEach((item) => {
                db.run('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.productId], (err) => {
                  if (err && !hasError) {
                    hasError = true;
                    return res.status(500).json({ message: 'Error updating stock' });
                  }
                  stockUpdated++;
                  if (stockUpdated === cartItems.length && !hasError) {
                    // Clear cart
                    db.run('DELETE FROM cart WHERE userId = ?', [userId], (err) => {
                      if (err) {
                        console.error('Error clearing cart:', err);
                      }
                      
                      res.status(201).json({
                        message: 'Order created successfully',
                        orderId,
                        totalAmount: parseFloat(totalAmount.toFixed(2))
                      });
                    });
                  }
                });
              });
            }
          });
        });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's orders
router.get('/', authenticateToken, (req, res) => {
  const userId = req.user.userId;

  const query = `
    SELECT o.*, 
           GROUP_CONCAT(oi.quantity || 'x ' || p.name) as items,
           COUNT(oi.id) as itemCount
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.orderId
    LEFT JOIN products p ON oi.productId = p.id
    WHERE o.userId = ?
    GROUP BY o.id
    ORDER BY o.createdAt DESC
  `;

  db.all(query, [userId], (err, orders) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    res.json(orders);
  });
});

// Get order details
router.get('/:orderId', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const orderId = req.params.orderId;

  // Get order info
  db.get('SELECT * FROM orders WHERE id = ? AND userId = ?', [orderId, userId], (err, order) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Get order items
    const itemsQuery = `
      SELECT oi.*, p.name, p.imageUrl, p.brand, p.partNumber
      FROM order_items oi
      JOIN products p ON oi.productId = p.id
      WHERE oi.orderId = ?
    `;

    db.all(itemsQuery, [orderId], (err, items) => {
      if (err) {
        return res.status(500).json({ message: 'Database error' });
      }

      res.json({
        ...order,
        items
      });
    });
  });
});

// Update order status (for admin use)
router.put('/:orderId/status', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const orderId = req.params.orderId;
  const { status, paymentStatus } = req.body;

  // Check if user is admin
  db.get('SELECT role FROM users WHERE id = ?', [userId], (err, user) => {
    if (err) {
      return res.status(500).json({ message: 'Database error' });
    }

    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const updateQuery = 'UPDATE orders SET status = ?, paymentStatus = ? WHERE id = ?';
    db.run(updateQuery, [status, paymentStatus, orderId], function(err) {
      if (err) {
        return res.status(500).json({ message: 'Error updating order' });
      }

      if (this.changes === 0) {
        return res.status(404).json({ message: 'Order not found' });
      }

      res.json({ message: 'Order updated successfully' });
    });
  });
});

module.exports = router;
