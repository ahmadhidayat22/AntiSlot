const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Platform = sequelize.define('Platform', {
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
    type: {
        type: DataTypes.ENUM('youtube'),
        allowNull: false,
        defaultValue: 'youtube'
    },
    channelId: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    channelName: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    accessToken: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    refreshToken: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    tokenExpiry: {
        type: DataTypes.DATE,
        allowNull: true
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'platforms',
    indexes: [
        { fields: ['user_id'] },
        { fields: ['type'] }
    ]
});

module.exports = Platform;
