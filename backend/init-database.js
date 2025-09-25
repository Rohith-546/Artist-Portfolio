const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./src/models/User');
const Order = require('./src/models/Order');
const Artwork = require('./src/models/Artwork');
const Commission = require('./src/models/Commission');
const Settings = require('./src/models/Settings');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/artist-portfolio-db';

const mongooseOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4
};

async function initializeDatabase() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, mongooseOptions);
    console.log('✅ Connected to MongoDB');
    
    // Get database information
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    
    console.log('📊 Database: artist-portfolio-db');
    console.log('📁 Existing collections:', collections.map(c => c.name));
    
    // Create indexes for better performance
    console.log('🔧 Creating database indexes...');
    
    // User indexes
    await User.createIndexes();
    console.log('  ✅ User indexes created');
    
    // Order indexes
    await Order.createIndexes();
    console.log('  ✅ Order indexes created');
    
    // Artwork indexes
    await Artwork.createIndexes();
    console.log('  ✅ Artwork indexes created');
    
    // Commission indexes
    await Commission.createIndexes();
    console.log('  ✅ Commission indexes created');
    
    // Settings indexes
    await Settings.createIndexes();
    console.log('  ✅ Settings indexes created');
    
    // Check if admin user exists, if not create one
    const adminUser = await User.findOne({ email: 'admin@admin.com' });
    if (!adminUser) {
      console.log('👤 Creating default admin user...');
      const admin = new User({
        name: 'Administrator',
        email: 'admin@admin.com',
        phone: '+1234567890',
        password: 'admin123', // This meets the 6+ character requirement and will be hashed by the pre-save hook
        role: 'admin',
        username: 'admin'
      });
      await admin.save();
      console.log('  ✅ Default admin user created');
      console.log('  📧 Email: admin@admin.com');
      console.log('  🔑 Password: admin123');
    } else {
      console.log('👤 Admin user already exists');
    }
    
    // Database statistics
    const stats = await db.stats();
    console.log(`💾 Database size: ${Math.round(stats.dataSize / 1024 / 1024 * 100) / 100} MB`);
    console.log(`📄 Total collections: ${stats.collections}`);
    console.log(`📋 Total documents: ${stats.objects}`);
    
    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('💡 Make sure MongoDB service is running:');
      console.log('   - Windows: Services -> MongoDB Server -> Start');
      console.log('   - Or run: net start MongoDB');
    }
    
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run initialization
if (require.main === module) {
  initializeDatabase();
}

module.exports = initializeDatabase;