const express = require('express');
const {
  createOrder,
  getUserOrders,
  getOrder,
  getAllOrders,
  updateOrderStatus,
  addOrderMessage,
  markMessagesRead,
  getOrderStats
} = require('../controllers/orderController');
const { auth, adminAuth } = require('../middleware/auth');
const { validateCreateOrder, validateUpdateOrderStatus, validateAddMessage } = require('../middleware/validation');

const router = express.Router();

// User routes - require authentication
router.post('/', auth, validateCreateOrder, createOrder);
router.get('/my-orders', auth, getUserOrders);
router.get('/:id', auth, getOrder);
router.post('/:id/messages', auth, validateAddMessage, addOrderMessage);
router.put('/:id/read', auth, markMessagesRead);

// Admin routes - require admin authentication
router.get('/', adminAuth, getAllOrders);
router.put('/:id/status', adminAuth, validateUpdateOrderStatus, updateOrderStatus);
router.get('/admin/stats', adminAuth, getOrderStats);

module.exports = router;