const { Sequelize } = require('sequelize');
const config = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    pool: dbConfig.pool
  }
);

const db = {};

// Import models
db.User = require('./User')(sequelize);
db.Contact = require('./Contact')(sequelize);
db.CallHistory = require('./CallHistory')(sequelize);

// Define associations
db.User.hasMany(db.Contact, { foreignKey: 'userId', as: 'contacts' });
db.Contact.belongsTo(db.User, { foreignKey: 'userId', as: 'user' });
db.Contact.belongsTo(db.User, { foreignKey: 'contactUserId', as: 'contactUser' });

db.User.hasMany(db.CallHistory, { foreignKey: 'callerId', as: 'outgoingCalls' });
db.User.hasMany(db.CallHistory, { foreignKey: 'receiverId', as: 'incomingCalls' });
db.CallHistory.belongsTo(db.User, { foreignKey: 'callerId', as: 'caller' });
db.CallHistory.belongsTo(db.User, { foreignKey: 'receiverId', as: 'receiver' });

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;

