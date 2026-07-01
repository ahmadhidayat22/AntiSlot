const { Platform, Detection, ActivityLog } = require('../models');
const youtubeService = require('../services/youtubeService');
const spamPredictor = require('../services/spamPredictionService');

// Chunk size for batch prediction to avoid overwhelming the ML API
const BATCH_CHUNK_SIZE = 50;

/**
 * @desc    Initiate YouTube OAuth flow
 * @route   GET /api/youtube/auth
 * @access  Private
 */
const initiateAuth = async (req, res, next) => {
    try {
        const authUrl = youtubeService.getAuthUrl();

        // Store user ID in session/state for callback
        // For simplicity, we'll pass it as state parameter
        const stateData = Buffer.from(JSON.stringify({
            userId: req.user.id
        })).toString('base64');

        const urlWithState = `${authUrl}&state=${stateData}`;

        res.json({
            success: true,
            data: { authUrl: urlWithState }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Handle OAuth callback
 * @route   GET /api/youtube/callback
 * @access  Public (but validates state)
 */
const handleCallback = async (req, res, next) => {
    try {
        const { code, state, error } = req.query;

        if (error) {
            return res.redirect(`${process.env.FRONTEND_URL}/dashboard/settings?error=${error}`);
        }

        if (!code || !state) {
            return res.redirect(`${process.env.FRONTEND_URL}/dashboard/settings?error=missing_params`);
        }

        // Decode state to get user ID
        const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
        const userId = stateData.userId;

        // Exchange code for tokens
        const tokens = await youtubeService.getTokens(code);
        youtubeService.setCredentials(tokens);

        // Get channel info
        const channelInfo = await youtubeService.getChannelInfo();

        if (!channelInfo) {
            return res.redirect(`${process.env.FRONTEND_URL}/dashboard/settings?error=no_channel`);
        }

        // Save or update platform connection
        const [platform, created] = await Platform.findOrCreate({
            where: { userId, type: 'youtube' },
            defaults: {
                userId,
                type: 'youtube',
                channelId: channelInfo.id,
                channelName: channelInfo.snippet.title,
                accessToken: tokens.access_token,
                refreshToken: tokens.refresh_token,
                tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
                isActive: true
            }
        });

        if (!created) {
            // Update existing connection
            platform.channelId = channelInfo.id;
            platform.channelName = channelInfo.snippet.title;
            platform.accessToken = tokens.access_token;
            if (tokens.refresh_token) {
                platform.refreshToken = tokens.refresh_token;
            }
            platform.tokenExpiry = tokens.expiry_date ? new Date(tokens.expiry_date) : null;
            platform.isActive = true;
            await platform.save();
        }

        // Log activity
        await ActivityLog.create({
            userId,
            action: 'connect_platform',
            targetId: platform.id,
            targetType: 'platform',
            metadata: {
                type: 'youtube',
                channelId: channelInfo.id,
                channelName: channelInfo.snippet.title
            }
        });

        res.redirect(`${process.env.FRONTEND_URL}/dashboard/settings?connected=youtube`);
    } catch (error) {
        console.error('OAuth callback error:', error);
        res.redirect(`${process.env.FRONTEND_URL}/dashboard/settings?error=oauth_failed`);
    }
};

/**
 * @desc    Get connected YouTube channel info
 * @route   GET /api/youtube/channel
 * @access  Private
 */
const getChannel = async (req, res, next) => {
    try {
        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        // Set credentials and refresh if needed
        await setupCredentials(platform);

        const channelInfo = await youtubeService.getChannelInfo();

        res.json({
            success: true,
            data: {
                channelId: channelInfo.id,
                title: channelInfo.snippet.title,
                description: channelInfo.snippet.description,
                thumbnail: channelInfo.snippet.thumbnails?.medium?.url,
                subscriberCount: channelInfo.statistics.subscriberCount,
                videoCount: channelInfo.statistics.videoCount,
                viewCount: channelInfo.statistics.viewCount
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get videos from connected channel
 * @route   GET /api/youtube/videos
 * @access  Private
 */
const getVideos = async (req, res, next) => {
    try {
        const { pageToken, limit = 20 } = req.query;

        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        await setupCredentials(platform);

        const result = await youtubeService.getVideos(
            platform.channelId,
            parseInt(limit),
            pageToken || null
        );

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get comments for a video
 * @route   GET /api/youtube/comments/:videoId
 * @access  Private
 */
const getComments = async (req, res, next) => {
    try {
        const { videoId } = req.params;
        const { pageToken, limit = 50 } = req.query;

        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        await setupCredentials(platform);

        const result = await youtubeService.getComments(
            videoId,
            parseInt(limit),
            pageToken || null
        );

        // Fetch existing detections from database for this video
        const existingDetections = await Detection.findAll({
            where: { userId: req.user.id, videoId, platform: 'youtube' }
        });

        // Build a map of commentId -> detection for quick lookup
        const detectionMap = {};
        existingDetections.forEach(d => {
            detectionMap[d.commentId] = d;
        });

        const hasBeenScanned = existingDetections.length > 0;

        // Merge comments with existing detection data
        const commentsWithDetections = result.comments.map(c => {
            const detection = detectionMap[c.commentId];
            if (detection) {
                return {
                    ...c,
                    analysis: {
                        isSpam: true,
                        label: 'SPAM',
                        confidence: detection.confidence,
                        probability: detection.confidence / 100,
                        text: c.text,
                        cleanedText: '',
                        threshold: 0.5
                    },
                    detectionId: detection.id,
                    detectionStatus: detection.status
                };
            }
            return {
                ...c,
                analysis: hasBeenScanned ? {
                    isSpam: false,
                    label: 'NOT_SPAM',
                    confidence: 0,
                    probability: 0,
                    text: c.text,
                    cleanedText: '',
                    threshold: 0.5
                } : null
            };
        });

        // Calculate stats from existing detections
        const batchStats = hasBeenScanned ? {
            total: result.comments.length,
            spamCount: Object.keys(detectionMap).filter(id =>
                result.comments.some(c => c.commentId === id)
            ).length,
            spamPercentage: result.comments.length > 0
                ? Math.round((Object.keys(detectionMap).filter(id =>
                    result.comments.some(c => c.commentId === id)
                ).length / result.comments.length) * 100)
                : 0
        } : null;

        res.json({
            success: true,
            data: {
                comments: commentsWithDetections,
                nextPageToken: result.nextPageToken,
                totalResults: result.totalResults,
                hasBeenScanned,
                batchStats
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get comments with spam analysis for a video
 * @route   GET /api/youtube/comments/:videoId/analyze
 * @access  Private
 */
const getCommentsWithAnalysis = async (req, res, next) => {
    try {
        const { videoId } = req.params;
        const { pageToken, limit = 50 } = req.query;

        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        await setupCredentials(platform);

        // Fetch comments from YouTube
        const result = await youtubeService.getComments(
            videoId,
            parseInt(limit),
            pageToken || null
        );

        // Guard: if no comments, return early
        if (!result.comments || result.comments.length === 0) {
            return res.json({
                success: true,
                data: {
                    comments: [],
                    nextPageToken: result.nextPageToken,
                    totalResults: result.totalResults,
                    batchStats: { total: 0, spamCount: 0, spamPercentage: 0 }
                }
            });
        }

        // Batch analyze comments via ML API (chunked)
        const texts = result.comments.map(c => c.text).filter(t => t && t.trim().length > 0);
        const prediction = await spamPredictor.predictBatchChunked(texts, BATCH_CHUNK_SIZE);

        // Merge comment data with analysis results
        let predIndex = 0;
        const commentsWithAnalysis = result.comments.map((comment) => {
            if (comment.text && comment.text.trim().length > 0) {
                return { ...comment, analysis: prediction.results[predIndex++] || null };
            }
            return { ...comment, analysis: null };
        });

        // Save spam detections to database (skip duplicates)
        const spamComments = commentsWithAnalysis.filter(c => c.analysis?.isSpam);
        let newDetectionsCount = 0;

        for (const spam of spamComments) {
            const [detection, created] = await Detection.findOrCreate({
                where: {
                    commentId: spam.commentId,
                    userId: req.user.id
                },
                defaults: {
                    userId: req.user.id,
                    platform: 'youtube',
                    videoId,
                    commentId: spam.commentId,
                    authorName: spam.authorName || 'Unknown',
                    authorAvatar: spam.authorAvatar,
                    commentText: spam.text,
                    keywords: [],
                    confidence: spam.analysis.confidence,
                    status: 'pending'
                }
            });

            if (created) newDetectionsCount++;
        }

        // Log activity if new detections were created
        if (newDetectionsCount > 0) {
            await ActivityLog.create({
                userId: req.user.id,
                action: 'scan',
                targetType: 'video',
                metadata: {
                    videoId,
                    totalComments: commentsWithAnalysis.length,
                    spamDetected: spamComments.length,
                    newDetections: newDetectionsCount
                }
            });
        }

        res.json({
            success: true,
            data: {
                comments: commentsWithAnalysis,
                nextPageToken: result.nextPageToken,
                totalResults: result.totalResults,
                batchStats: prediction.batchStats,
                newDetections: newDetectionsCount
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Scan video comments for spam (with chunked batch processing)
 * @route   POST /api/youtube/scan/:videoId
 * @access  Private
 */
const scanVideoComments = async (req, res, next) => {
    try {
        const { videoId } = req.params;
        const { limit = 200 } = req.body;

        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        await setupCredentials(platform);

        // Fetch all comments
        const comments = await youtubeService.getAllComments(videoId, limit);

        // Batch predict with chunking (50 comments per chunk)
        const texts = comments.map(c => c.text);
        const prediction = await spamPredictor.predictBatchChunked(texts, BATCH_CHUNK_SIZE);

        // Process results
        const spamDetections = [];
        const nonSpam = [];

        prediction.results.forEach((analysis, index) => {
            const comment = comments[index];

            if (analysis.isSpam) {
                spamDetections.push({
                    ...comment,
                    analysis
                });
            } else {
                nonSpam.push(comment);
            }
        });

        // Create detection records for spam comments
        const detections = await Promise.all(
            spamDetections.map(spam =>
                Detection.create({
                    userId: req.user.id,
                    platform: 'youtube',
                    videoId,
                    commentId: spam.commentId,
                    authorName: spam.authorName,
                    authorAvatar: spam.authorAvatar,
                    commentText: spam.text,
                    keywords: [],
                    confidence: spam.analysis.confidence,
                    status: req.user.autoPilot && spam.analysis.confidence >= 80 ? 'deleted' : 'pending'
                })
            )
        );

        // If auto-pilot and high confidence, delete on YouTube
        if (req.user.autoPilot) {
            const highConfidenceSpam = spamDetections.filter(s => s.analysis.confidence >= 80);
            for (const spam of highConfidenceSpam) {
                try {
                    await youtubeService.deleteComment(spam.commentId);
                } catch (deleteError) {
                    console.error('Failed to delete comment:', deleteError.message);
                }
            }
        }

        // Log activity
        await ActivityLog.create({
            userId: req.user.id,
            action: 'scan',
            targetType: 'video',
            metadata: {
                videoId,
                totalComments: comments.length,
                spamDetected: spamDetections.length,
                autoDeleted: req.user.autoPilot ?
                    spamDetections.filter(s => s.analysis.confidence >= 80).length : 0
            }
        });

        res.json({
            success: true,
            data: {
                totalScanned: comments.length,
                spamDetected: spamDetections.length,
                autoDeleted: req.user.autoPilot ?
                    spamDetections.filter(s => s.analysis.confidence >= 80).length : 0,
                batchStats: prediction.batchStats,
                detections: spamDetections.map((s, i) => ({
                    id: detections[i]?.id,
                    authorName: s.authorName,
                    text: s.text.substring(0, 100) + (s.text.length > 100 ? '...' : ''),
                    confidence: s.analysis.confidence,
                    label: s.analysis.label,
                    status: detections[i]?.status
                }))
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Delete comment on YouTube
 * @route   DELETE /api/youtube/comments/:commentId
 * @access  Private
 */
const deleteComment = async (req, res, next) => {
    try {
        const { commentId } = req.params;

        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        await setupCredentials(platform);

        await youtubeService.deleteComment(commentId);

        // Update detection status if exists
        await Detection.update(
            { status: 'deleted' },
            { where: { commentId, userId: req.user.id } }
        );

        res.json({
            success: true,
            message: 'Comment deleted on YouTube'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Mark comment as spam on YouTube
 * @route   POST /api/youtube/comments/:commentId/spam
 * @access  Private
 */
const markCommentAsSpam = async (req, res, next) => {
    try {
        const { commentId } = req.params;

        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        await setupCredentials(platform);

        await youtubeService.markAsSpam(commentId);

        // Update detection status if exists
        await Detection.update(
            { status: 'deleted' },
            { where: { commentId, userId: req.user.id } }
        );

        res.json({
            success: true,
            message: 'Comment marked as spam on YouTube'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Ban a user on YouTube (hide all their comments)
 * @route   POST /api/youtube/comments/:commentId/ban
 * @access  Private
 */
const banUser = async (req, res, next) => {
    try {
        const { commentId } = req.params;

        const platform = await Platform.findOne({
            where: { userId: req.user.id, type: 'youtube', isActive: true }
        });

        if (!platform) {
            return res.status(404).json({
                success: false,
                message: 'YouTube not connected'
            });
        }

        await setupCredentials(platform);

        await youtubeService.banUser(platform.channelId, commentId);

        // Update detection status if exists
        await Detection.update(
            { status: 'banned' },
            { where: { commentId, userId: req.user.id } }
        );

        res.json({
            success: true,
            message: 'User banned on YouTube'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Helper: Setup YouTube credentials with refresh
 */
async function setupCredentials(platform) {
    // Check if token is expired
    const now = new Date();
    const tokenExpiry = platform.tokenExpiry ? new Date(platform.tokenExpiry) : null;

    if (tokenExpiry && tokenExpiry <= now && platform.refreshToken) {
        // Refresh the token
        const newTokens = await youtubeService.refreshAccessToken(platform.refreshToken);
        platform.accessToken = newTokens.access_token;
        if (newTokens.refresh_token) {
            platform.refreshToken = newTokens.refresh_token;
        }
        platform.tokenExpiry = newTokens.expiry_date ? new Date(newTokens.expiry_date) : null;
        await platform.save();
    }

    youtubeService.setCredentials({
        access_token: platform.accessToken,
        refresh_token: platform.refreshToken
    });
}

module.exports = {
    initiateAuth,
    handleCallback,
    getChannel,
    getVideos,
    getComments,
    getCommentsWithAnalysis,
    scanVideoComments,
    deleteComment,
    markCommentAsSpam,
    banUser
};
