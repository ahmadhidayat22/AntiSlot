const User = require('./User');
const Detection = require('./Detection');
const Platform = require('./Platform');
const ActivityLog = require('./ActivityLog');

// Define associations
User.hasMany(Detection, { foreignKey: 'userId', as: 'detections' });
Detection.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Platform, { foreignKey: 'userId', as: 'platforms' });
Platform.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(ActivityLog, { foreignKey: 'userId', as: 'activityLogs' });
ActivityLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
    User,
    Detection,
    Platform,
    ActivityLog
};
