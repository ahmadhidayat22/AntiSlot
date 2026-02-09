const { Detection, ActivityLog } = require('../models');
const { analyzeText, batchAnalyze } = require('../services/spamAnalyzer');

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

        const analysis = analyzeText(text);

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
                keywords: analysis.keywords,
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

        const results = batchAnalyze(comments);
        const spamComments = results.filter(r => r.isSpam);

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
                    keywords: spam.keywords,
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
                detections: detections.map(d => d.id)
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
