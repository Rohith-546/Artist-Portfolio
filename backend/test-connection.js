const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/artist-portfolio-db';

async function testConnection() {
  console.log('🔄 Testing MongoDB connection...');
  console.log(`📍 Connecting to: ${MONGODB_URI}`);
  
  try {
    // Connection options for MongoDB 8.2
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    };
    
    await mongoose.connect(MONGODB_URI, options);
    
    console.log('✅ Successfully connected to MongoDB!');
    
    // Get server info
    const admin = mongoose.connection.db.admin();
    const serverStatus = await admin.serverStatus();
    
    console.log('📊 MongoDB Server Information:');
    console.log(`   Version: ${serverStatus.version}`);
    console.log(`   Host: ${serverStatus.host}`);
    console.log(`   Process: ${serverStatus.process}`);
    console.log(`   Uptime: ${Math.floor(serverStatus.uptime)} seconds`);
    
    // Test database operations
    console.log('\n🧪 Testing database operations...');
    
    // List databases
    const adminDb = mongoose.connection.db.admin();
    const databases = await adminDb.listDatabases();
    console.log('📁 Available databases:');
    databases.databases.forEach(db => {
      console.log(`   - ${db.name} (${Math.round(db.sizeOnDisk / 1024)} KB)`);
    });
    
    // List collections in current database
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`📋 Collections in 'artist-portfolio-db':`);
    if (collections.length > 0) {
      collections.forEach(collection => {
        console.log(`   - ${collection.name}`);
      });
    } else {
      console.log('   No collections found (this is normal for a new database)');
    }
    
    // Test basic operations
    console.log('\n✅ Database connection test passed!');
    console.log('💡 Your MongoDB 8.2 installation is working correctly');
    
  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n🔧 Troubleshooting steps:');
      console.log('1. Check if MongoDB service is running:');
      console.log('   - Open Services (services.msc)');
      console.log('   - Find "MongoDB Server" service');
      console.log('   - Make sure it\'s running');
      console.log('\n2. Or start MongoDB manually:');
      console.log('   - Run: net start MongoDB');
      console.log('   - Or: mongod --dbpath "C:\\Program Files\\MongoDB\\Server\\8.0\\data"');
    } else if (error.message.includes('Authentication failed')) {
      console.log('\n🔧 Authentication issue:');
      console.log('- Check your MongoDB credentials in .env file');
      console.log('- Make sure auth is configured correctly');
    } else {
      console.log('\n🔧 Other connection issues:');
      console.log('- Verify MongoDB is installed and running');
      console.log('- Check firewall settings');
      console.log('- Verify port 27017 is available');
    }
    
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the test
testConnection();