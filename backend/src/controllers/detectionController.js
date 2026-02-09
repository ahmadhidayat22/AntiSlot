const { Detection, ActivityLog } = require('../models');
const { Op } = require('sequelize');

// @desc    Get all detections (paginated)
// @route   GET /api/detections
// @access  Private
const getDetections = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const status = req.query.status;
        const offset = (page - 1) * limit;

        const where = { userId: req.user.id };
        if (status && ['pending', 'kept', 'deleted', 'banned'].includes(status)) {
            where.status = status;
        }

        const { count, rows } = await Detection.findAndCountAll({
            where,
            order: [['createdAt', 'DESC']],
            limit,
            offset
        });

        res.json({
            success: true,
            data: {
                detections: rows,
                pagination: {
                    total: count,
                    page,
                    pages: Math.ceil(count / limit),
                    limit
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get single detection
// @route   GET /api/detections/:id
// @access  Private
const getDetection = async (req, res, next) => {
    try {
        const detection = await Detection.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!detection) {
            return res.status(404).json({
                success: false,
                message: 'Detection not found'
            });
        }

        res.json({
            success: true,
            data: detection
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update detection status (keep/delete/ban)
// @route   PATCH /api/detections/:id
// @access  Private
const updateDetection = async (req, res, next) => {
    try {
        const { status } = req.body;

        if (!['kept', 'deleted', 'banned'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be: kept, deleted, or banned'
            });
        }

        const detection = await Detection.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!detection) {
            return res.status(404).json({
                success: false,
                message: 'Detection not found'
            });
        }

        detection.status = status;
        await detection.save();

        // Log activity
        await ActivityLog.create({
            userId: req.user.id,
            action: status === 'kept' ? 'keep' : status === 'deleted' ? 'delete' : 'ban',
            targetId: detection.id,
            targetType: 'detection',
            metadata: { commentId: detection.commentId }
        });

        res.json({
            success: true,
            message: `Comment ${status}`,
            data: detection
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete detection record
// @route   DELETE /api/detections/:id
// @access  Private
const deleteDetection = async (req, res, next) => {
    try {
        const detection = await Detection.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!detection) {
            return res.status(404).json({
                success: false,
                message: 'Detection not found'
            });
        }

        await detection.destroy();

        res.json({
            success: true,
            message: 'Detection removed'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Bulk update detections
// @route   PATCH /api/detections/bulk
// @access  Private
const bulkUpdateDetections = async (req, res, next) => {
    try {
        const { ids, status } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No detection IDs provided'
            });
        }

        if (!['kept', 'deleted', 'banned'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status'
            });
        }

        await Detection.update(
            { status },
            { where: { id: { [Op.in]: ids }, userId: req.user.id } }
        );

        res.json({
            success: true,
            message: `${ids.length} detections updated to ${status}`
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDetections,
    getDetection,
    updateDetection,
    deleteDetection,
    bulkUpdateDetections
};
