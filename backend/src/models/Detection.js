const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Detection = sequelize.define('Detection', {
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
    platform: {
        type: DataTypes.ENUM('youtube'),
        allowNull: false,
        defaultValue: 'youtube'
    },
    videoId: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    commentId: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    authorName: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    authorAvatar: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    commentText: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    keywords: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: []
    },
    confidence: {
        type: DataTypes.FLOAT,
        allowNull: false,
        validate: {
            min: 0,
            max: 100
        }
    },
    status: {
        type: DataTypes.ENUM('pending', 'kept', 'deleted', 'banned'),
        defaultValue: 'pending'
    }
}, {
    tableName: 'detections',
    indexes: [
        { fields: ['user_id'] },
        { fields: ['status'] },
        { fields: ['created_at'] }
    ]
});

module.exports = Detection;
