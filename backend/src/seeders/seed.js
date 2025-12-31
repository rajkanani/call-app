require('dotenv').config();
const db = require('../models');

const seedUsers = [
  {
    email: 'alice@example.com',
    password: 'password123',
    displayName: 'Alice Johnson',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=alice'
  },
  {
    email: 'bob@example.com',
    password: 'password123',
    displayName: 'Bob Smith',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=bob'
  },
  {
    email: 'charlie@example.com',
    password: 'password123',
    displayName: 'Charlie Brown',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=charlie'
  },
  {
    email: 'diana@example.com',
    password: 'password123',
    displayName: 'Diana Prince',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=diana'
  },
  {
    email: 'eve@example.com',
    password: 'password123',
    displayName: 'Eve Williams',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=eve'
  }
];

const seed = async () => {
  try {
    console.log('🌱 Starting database seeding...');
    
    // Sync database
    await db.sequelize.sync({ alter: true });
    console.log('✅ Database synced');

    // Check if users already exist
    const existingUsers = await db.User.count();
    if (existingUsers > 0) {
      console.log('⏭️  Users already exist, skipping seed');
      process.exit(0);
    }

    // Create users
    const createdUsers = [];
    for (const userData of seedUsers) {
      const user = await db.User.create(userData);
      createdUsers.push(user);
      console.log(`✅ Created user: ${user.displayName}`);
    }

    // Create contacts (each user is a contact of the others)
    for (let i = 0; i < createdUsers.length; i++) {
      for (let j = 0; j < createdUsers.length; j++) {
        if (i !== j) {
          await db.Contact.create({
            userId: createdUsers[i].id,
            contactUserId: createdUsers[j].id,
            isFavorite: j === 0 // First contact is favorite
          });
        }
      }
    }
    console.log('✅ Created contacts');

    // Create some sample call history
    const sampleCalls = [
      {
        callerId: createdUsers[0].id,
        receiverId: createdUsers[1].id,
        callType: 'video',
        status: 'completed',
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(Date.now() - 3000000),
        duration: 600
      },
      {
        callerId: createdUsers[1].id,
        receiverId: createdUsers[0].id,
        callType: 'video',
        status: 'missed'
      },
      {
        callerId: createdUsers[2].id,
        receiverId: createdUsers[0].id,
        callType: 'audio',
        status: 'completed',
        startTime: new Date(Date.now() - 86400000),
        endTime: new Date(Date.now() - 86100000),
        duration: 300
      }
    ];

    for (const callData of sampleCalls) {
      await db.CallHistory.create(callData);
    }
    console.log('✅ Created sample call history');

    console.log('\n🎉 Seeding completed successfully!');
    console.log('\n📧 Test accounts:');
    console.log('   alice@example.com / password123');
    console.log('   bob@example.com / password123');
    console.log('   charlie@example.com / password123');
    console.log('   diana@example.com / password123');
    console.log('   eve@example.com / password123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seed();

