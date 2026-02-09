const { Platform, ActivityLog } = require('../models');

// @desc    Get connected platforms
// @route   GET /api/platforms
// @access  Private
const getPlatforms = async (req, res, next) => {
    try {
        const platforms = await Platform.findAll({
            where: { userId: req.user.id },
            attributes: ['id', 'type', 'channelId', 'channelName', 'isActive', 'createdAt']
        });

        res.json({
            success: true,
            data: platforms
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Connect YouTube
// @route   POST /api/platforms/youtube
// @access  Private
const connectYouTube = async (req, res, next) => {
    try {
        const { channelId, channelName, accessToken, refreshToken } = req.body;

        // Check if already connected
        const existing = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube' }
        });

        if (existing) {
            // Update existing
            existing.channelId = channelId || existing.channelId;
            existing.channelName = channelName || existing.channelName;
            existing.accessToken = accessToken || existing.accessToken;
            existing.refreshToken = refreshToken || existing.refreshToken;
            existing.isActive = true;
            await existing.save();

            return res.json({
                success: true,
                message: 'YouTube connection updated',
                data: existing
            });
        }

        // Create new connection
        const platform = await Platform.create({
            userId: req.user.id,
            type: 'youtube',
            channelId,
            channelName,
            accessToken,
            refreshToken,
            isActive: true
        });

        // Log activity
        await ActivityLog.create({
            userId: req.user.id,
            action: 'connect_platform',
            targetId: platform.id,
            targetType: 'platform',
            metadata: { type: 'youtube', channelId }
        });

        res.status(201).json({
            success: true,
            message: 'YouTube connected successfully',
            data: platform
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Disconnect platform
// @route   DELETE /api/platforms/:id
// @access  Private
const disconnectPlatform = async (req, res, next) => {
    try {
        const platform = await Platform.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'Platform not found'
            });
        }

        // Log activity before deletion
        await ActivityLog.create({
            userId: req.user.id,
            action: 'disconnect_platform',
            targetId: platform.id,
            targetType: 'platform',
            metadata: { type: platform.type, channelId: platform.channelId }
        });

        await platform.destroy();

        res.json({
            success: true,
            message: 'Platform disconnected'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Toggle platform active status
// @route   PATCH /api/platforms/:id/toggle
// @access  Private
const togglePlatform = async (req, res, next) => {
    try {
        const platform = await Platform.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'Platform not found'
            });
        }

        platform.isActive = !platform.isActive;
        await platform.save();

        res.json({
            success: true,
            message: `Platform ${platform.isActive ? 'activated' : 'deactivated'}`,
            data: platform
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getPlatforms,
    connectYouTube,
    disconnectPlatform,
    togglePlatform
};
