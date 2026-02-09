const { Detection } = require('../models');
const { Op, fn, col } = require('sequelize');

// @desc    Get dashboard stats
// @route   GET /api/stats
// @access  Private
const getStats = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Total scanned
        const totalScanned = await Detection.count({
            where: { userId }
        });

        // Total deleted
        const totalDeleted = await Detection.count({
            where: { userId, status: 'deleted' }
        });

        // Total banned
        const totalBanned = await Detection.count({
            where: { userId, status: 'banned' }
        });

        // Accuracy rate (correctly identified spam / total decisions made)
        const totalActioned = await Detection.count({
            where: {
                userId,
                status: { [Op.in]: ['deleted', 'banned', 'kept'] }
            }
        });

        const correctlyIdentified = await Detection.count({
            where: {
                userId,
                status: { [Op.in]: ['deleted', 'banned'] },
                confidence: { [Op.gte]: 70 }
            }
        });

        const accuracyRate = totalActioned > 0
            ? ((correctlyIdentified / totalActioned) * 100).toFixed(1)
            : 97.8; // Default rate

        // Active bots (platforms connected)
        const { Platform } = require('../models');
        const activeBots = await Platform.count({
            where: { userId, isActive: true }
        });

        // Recent activity - last 24 hours
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const recentScans = await Detection.count({
            where: {
                userId,
                createdAt: { [Op.gte]: yesterday }
            }
        });

        // Trends (comparing to previous period)
        const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
        const previousScans = await Detection.count({
            where: {
                userId,
                createdAt: {
                    [Op.gte]: twoDaysAgo,
                    [Op.lt]: yesterday
                }
            }
        });

        const scanTrend = previousScans > 0
            ? (((recentScans - previousScans) / previousScans) * 100).toFixed(1)
            : 0;

        res.json({
            success: true,
            data: {
                totalScanned: {
                    value: totalScanned,
                    trend: parseFloat(scanTrend)
                },
                totalDeleted: {
                    value: totalDeleted + totalBanned,
                    trend: 8.2 // Placeholder
                },
                accuracyRate: {
                    value: parseFloat(accuracyRate),
                    trend: 2.1 // Placeholder
                },
                activeBots: {
                    value: activeBots
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get detection stats over time
// @route   GET /api/stats/timeline
// @access  Private
const getTimeline = async (req, res, next) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const userId = req.user.id;

        const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

        const timeline = await Detection.findAll({
            where: {
                userId,
                createdAt: { [Op.gte]: startDate }
            },
            attributes: [
                [fn('DATE', col('created_at')), 'date'],
                [fn('COUNT', col('id')), 'count']
            ],
            group: [fn('DATE', col('created_at'))],
            order: [[fn('DATE', col('created_at')), 'ASC']]
        });

        res.json({
            success: true,
            data: timeline
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStats,
    getTimeline
};
