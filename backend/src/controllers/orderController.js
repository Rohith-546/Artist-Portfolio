const Order = require('../models/Order');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// Create a new order
const createOrder = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation errors', 
        errors: errors.array() 
      });
    }

    const userId = req.user.userId;
    const orderData = {
      ...req.body,
      user: userId
    };

    const order = new Order(orderData);
    
    // Calculate pricing if needed
    const settings = { basePrice: 150 }; // You can get this from settings model
    order.calculatePrice(settings);
    
    await order.save();
    await order.populate('user', 'name email phone');

    res.status(201).json({
      message: 'Order created successfully',
      order
    });
  } catch (error) {
    console.error('Create order error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: messages.join('. ') 
      });
    }
    
    res.status(500).json({ message: 'Server error creating order' });
  }
};

// Get user's orders
const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const orders = await Order.find({ user: userId })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments({ user: userId });

    res.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({ message: 'Server error fetching orders' });
  }
};

// Get single order (user can only see their own orders)
const getOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;

    let query = { _id: id };
    
    // If not admin, user can only see their own orders
    if (userRole !== 'admin') {
      query.user = userId;
    }

    const order = await Order.findOne(query)
      .populate('user', 'name email phone avatar address');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({ order });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ message: 'Server error fetching order' });
  }
};

// Get all orders (Admin only)
const getAllOrders = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status;
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder || 'desc';

    // Build query
    let query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const orders = await Order.find(query)
      .populate('user', 'name email phone avatar')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments(query);

    // Get status counts for filter options
    const statusCounts = await Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      },
      statusCounts: statusCounts.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    });
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({ message: 'Server error fetching orders' });
  }
};

// Update order status (Admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, message, pricing } = req.body;

    const order = await Order.findById(id)
      .populate('user', 'name email phone');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Update status
    if (status) {
      order.status = status;
    }

    // Update pricing if provided
    if (pricing) {
      order.pricing = { ...order.pricing, ...pricing };
      if (status === 'quoted') {
        order.pricing.quotedAt = new Date();
        order.pricing.validUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
      }
    }

    // Add message if provided
    if (message) {
      order.communication.push({
        from: 'admin',
        message,
        timestamp: new Date(),
        isRead: false
      });
    }

    await order.save();

    res.json({
      message: 'Order updated successfully',
      order
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Server error updating order' });
  }
};

// Add message to order
const addOrderMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if user has access to this order
    if (userRole !== 'admin' && order.user.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    order.communication.push({
      from: userRole === 'admin' ? 'admin' : 'user',
      message,
      timestamp: new Date(),
      isRead: false
    });

    await order.save();

    res.json({
      message: 'Message added successfully',
      communication: order.communication[order.communication.length - 1]
    });
  } catch (error) {
    console.error('Add order message error:', error);
    res.status(500).json({ message: 'Server error adding message' });
  }
};

// Mark messages as read
const markMessagesRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if user has access to this order
    if (userRole !== 'admin' && order.user.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Mark messages as read based on user role
    const fromRole = userRole === 'admin' ? 'user' : 'admin';
    order.communication.forEach(msg => {
      if (msg.from === fromRole) {
        msg.isRead = true;
      }
    });

    await order.save();

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark messages read error:', error);
    res.status(500).json({ message: 'Server error marking messages as read' });
  }
};

// Get order statistics (Admin only)
const getOrderStats = async (req, res) => {
  try {
    const stats = await Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$pricing.totalPrice' }
        }
      }
    ]);

    const totalOrders = await Order.countDocuments();
    const totalRevenue = await Order.aggregate([
      {
        $match: { status: { $in: ['completed', 'delivered'] } }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$pricing.totalPrice' }
        }
      }
    ]);

    const monthlyStats = await Order.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          revenue: { $sum: '$pricing.totalPrice' }
        }
      },
      {
        $sort: { '_id.year': -1, '_id.month': -1 }
      },
      {
        $limit: 12
      }
    ]);

    res.json({
      statusStats: stats,
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      monthlyStats
    });
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({ message: 'Server error fetching statistics' });
  }
};

module.exports = {
  createOrder,
  getUserOrders,
  getOrder,
  getAllOrders,
  updateOrderStatus,
  addOrderMessage,
  markMessagesRead,
  getOrderStats
};