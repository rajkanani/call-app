// Database sync utility
require('dotenv').config();
const db = require('../models');

const sync = async () => {
  try {
    console.log('🔄 Syncing database...');
    
    // Force sync (drops and recreates tables)
    // WARNING: This will delete all data!
    const force = process.argv.includes('--force');
    
    if (force) {
      console.log('⚠️  Force mode: dropping and recreating all tables');
    }

    await db.sequelize.sync({ force, alter: !force });
    
    console.log('✅ Database synced successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database sync failed:', error);
    process.exit(1);
  }
};

sync();

