const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  artworkType: {
    type: String,
    required: [true, 'Artwork type is required'],
    enum: ['portrait', 'landscape', 'abstract', 'still-life', 'custom', 'digital', 'traditional']
  },
  medium: {
    type: String,
    required: [true, 'Medium is required'],
    enum: ['oil', 'watercolor', 'acrylic', 'digital', 'charcoal', 'pencil', 'mixed-media']
  },
  size: {
    type: String,
    required: [true, 'Size is required'],
    enum: ['S', 'M', 'L', 'XL', 'custom']
  },
  customSize: {
    width: Number,
    height: Number,
    unit: {
      type: String,
      enum: ['inches', 'cm'],
      default: 'inches'
    }
  },
  numberOfPersons: {
    type: Number,
    default: 1,
    min: 1,
    max: 10
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  specialInstructions: {
    type: String,
    maxlength: [1000, 'Special instructions cannot exceed 1000 characters']
  },
  referenceImages: [{
    url: String,
    publicId: String,
    filename: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  budget: {
    min: Number,
    max: Number,
    currency: {
      type: String,
      default: 'USD'
    }
  },
  deadline: {
    type: Date,
    validate: {
      validator: function(date) {
        return date > new Date();
      },
      message: 'Deadline must be in the future'
    }
  },
  urgency: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: [
      'pending',           // Just submitted
      'reviewing',         // Artist is reviewing
      'quoted',           // Price quote provided
      'accepted',         // Customer accepted quote
      'rejected',         // Customer rejected quote
      'in-progress',      // Work in progress
      'review',           // Ready for customer review
      'revisions',        // Customer requested changes
      'completed',        // Work completed and approved
      'delivered',        // Delivered to customer
      'cancelled'         // Order cancelled
    ],
    default: 'pending'
  },
  pricing: {
    basePrice: Number,
    sizeMultiplier: Number,
    personMultiplier: Number,
    rushFee: Number,
    totalPrice: Number,
    quotedAt: Date,
    validUntil: Date
  },
  communication: [{
    from: {
      type: String,
      enum: ['user', 'admin'],
      required: true
    },
    message: {
      type: String,
      required: true
    },
    attachments: [{
      url: String,
      filename: String,
      type: String
    }],
    timestamp: {
      type: Date,
      default: Date.now
    },
    isRead: {
      type: Boolean,
      default: false
    }
  }],
  progressUpdates: [{
    stage: {
      type: String,
      enum: ['sketch', 'underpainting', 'details', 'finishing', 'final'],
      required: true
    },
    description: String,
    images: [{
      url: String,
      publicId: String
    }],
    updatedAt: {
      type: Date,
      default: Date.now
    }
  }],
  deliveryInfo: {
    method: {
      type: String,
      enum: ['pickup', 'shipping', 'digital'],
      default: 'shipping'
    },
    address: {
      name: String,
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
      phone: String
    },
    trackingNumber: String,
    deliveredAt: Date
  },
  payment: {
    method: String,
    status: {
      type: String,
      enum: ['pending', 'paid', 'partial', 'refunded'],
      default: 'pending'
    },
    transactions: [{
      amount: Number,
      type: {
        type: String,
        enum: ['deposit', 'balance', 'refund']
      },
      transactionId: String,
      processedAt: Date
    }]
  },
  rating: {
    score: {
      type: Number,
      min: 1,
      max: 5
    },
    review: String,
    ratedAt: Date
  }
}, {
  timestamps: true
});

// Generate order number before saving
orderSchema.pre('save', function(next) {
  if (!this.orderNumber) {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    this.orderNumber = `ORD-${timestamp}${random}`.toUpperCase();
  }
  next();
});

// Calculate total price
orderSchema.methods.calculatePrice = function(settings) {
  if (!settings) return 0;
  
  const sizeMultipliers = {
    'S': 1,
    'M': 1.5,
    'L': 2,
    'XL': 2.5,
    'custom': 2
  };
  
  const basePrice = settings.basePrice || 150;
  const sizeMultiplier = sizeMultipliers[this.size] || 1;
  const personMultiplier = this.numberOfPersons || 1;
  const rushMultiplier = this.urgency === 'high' ? 1.3 : 1;
  
  const totalPrice = basePrice * sizeMultiplier * personMultiplier * rushMultiplier;
  
  this.pricing = {
    ...this.pricing,
    basePrice,
    sizeMultiplier,
    personMultiplier,
    rushFee: totalPrice * (rushMultiplier - 1),
    totalPrice: Math.round(totalPrice * 100) / 100
  };
  
  return this.pricing.totalPrice;
};

// Add communication message
orderSchema.methods.addMessage = function(from, message, attachments = []) {
  this.communication.push({
    from,
    message,
    attachments,
    timestamp: new Date(),
    isRead: false
  });
  return this.save();
};

// Update status with automatic timestamp
orderSchema.methods.updateStatus = function(newStatus, message = null) {
  this.status = newStatus;
  
  if (message) {
    this.addMessage('admin', `Status updated to ${newStatus}: ${message}`);
  }
  
  return this.save();
};

module.exports = mongoose.model('Order', orderSchema);