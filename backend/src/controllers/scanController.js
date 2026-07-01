const { Detection, ActivityLog } = require('../models');
const spamPredictor = require('../services/spamPredictionService');

// @desc    Analyze single comment
// @route   POST /api/scan/analyze
// @access  Private
const analyzeComment = async (req, res, next) => {
    try {
        const { text, videoId, commentId, authorName, authorAvatar } = req.body;

        if (!text) {
            return res.status(400).json({
                success: false,
                message: 'Text is required'
            });
        }

        const analysis = await spamPredictor.predictSingle(text);

        // If spam detected, create detection record
        if (analysis.isSpam) {
            const detection = await Detection.create({
                userId: req.user.id,
                platform: 'youtube',
                videoId,
                commentId,
                authorName: authorName || 'Unknown',
                authorAvatar,
                commentText: text,
                keywords: [],
                confidence: analysis.confidence,
                status: req.user.autoPilot ? 'deleted' : 'pending'
            });

            // Log activity
            await ActivityLog.create({
                userId: req.user.id,
                action: 'scan',
                targetId: detection.id,
                targetType: 'detection',
                metadata: { confidence: analysis.confidence, autoDeleted: req.user.autoPilot }
            });

            return res.json({
                success: true,
                data: {
                    ...analysis,
                    detection,
                    autoDeleted: req.user.autoPilot
                }
            });
        }

        res.json({
            success: true,
            data: analysis
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Batch analyze comments
// @route   POST /api/scan/batch
// @access  Private
const batchAnalyzeComments = async (req, res, next) => {
    try {
        const { comments } = req.body;

        if (!Array.isArray(comments) || comments.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Comments array is required'
            });
        }

        // Extract texts for batch prediction
        const texts = comments.map(c => c.text || c.commentText);
        const batchResult = await spamPredictor.predictBatchChunked(texts, 50);

        // Map results back to comments and find spam
        const spamComments = [];
        batchResult.results.forEach((result, index) => {
            if (result.isSpam) {
                spamComments.push({
                    ...comments[index],
                    ...result
                });
            }
        });

        // Create detection records for spam
        const detections = await Promise.all(
            spamComments.map(spam =>
                Detection.create({
                    userId: req.user.id,
                    platform: 'youtube',
                    videoId: spam.videoId,
                    commentId: spam.commentId,
                    authorName: spam.authorName || 'Unknown',
                    authorAvatar: spam.authorAvatar,
                    commentText: spam.text || spam.commentText,
                    keywords: [],
                    confidence: spam.confidence,
                    status: req.user.autoPilot ? 'deleted' : 'pending'
                })
            )
        );

        res.json({
            success: true,
            data: {
                total: comments.length,
                spamDetected: spamComments.length,
                autoDeleted: req.user.autoPilot ? spamComments.length : 0,
                detections: detections.map(d => d.id),
                batchStats: batchResult.batchStats
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    analyzeComment,
    batchAnalyzeComments
};
