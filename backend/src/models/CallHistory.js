const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const CallHistory = sequelize.define('CallHistory', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    callerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    receiverId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    callType: {
      type: DataTypes.ENUM('video', 'audio'),
      defaultValue: 'video'
    },
    status: {
      type: DataTypes.ENUM('completed', 'missed', 'rejected', 'failed'),
      defaultValue: 'completed'
    },
    startTime: {
      type: DataTypes.DATE,
      allowNull: true
    },
    endTime: {
      type: DataTypes.DATE,
      allowNull: true
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Duration in seconds'
    }
  }, {
    tableName: 'call_history',
    timestamps: true
  });

  return CallHistory;
};

