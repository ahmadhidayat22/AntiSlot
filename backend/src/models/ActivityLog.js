const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ActivityLog = sequelize.define('ActivityLog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    action: {
        type: DataTypes.ENUM('login', 'logout', 'scan', 'keep', 'delete', 'ban', 'connect_platform', 'disconnect_platform'),
        allowNull: false
    },
    targetId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    targetType: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    metadata: {
        type: DataTypes.JSON,
        allowNull: true
    },
    ipAddress: {
        type: DataTypes.STRING(45),
        allowNull: true
    }
}, {
    tableName: 'activity_logs',
    indexes: [
        { fields: ['user_id'] },
        { fields: ['action'] },
        { fields: ['created_at'] }
    ]
});

module.exports = ActivityLog;
