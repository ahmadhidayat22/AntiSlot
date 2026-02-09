const { Platform, Detection, ActivityLog } = require('../models');
const youtubeService = require('../services/youtubeService');
const { analyzeText } = require('../services/spamAnalyzer');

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

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Scan video comments for spam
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

        // Analyze each comment
        const spamDetections = [];
        const nonSpam = [];

        for (const comment of comments) {
            const analysis = analyzeText(comment.text);

            if (analysis.isSpam) {
                // Create detection record
                const detection = await Detection.create({
                    userId: req.user.id,
                    platform: 'youtube',
                    videoId,
                    commentId: comment.commentId,
                    authorName: comment.authorName,
                    authorAvatar: comment.authorAvatar,
                    commentText: comment.text,
                    keywords: analysis.keywords,
                    confidence: analysis.confidence,
                    status: req.user.autoPilot && analysis.confidence >= 80 ? 'deleted' : 'pending'
                });

                // If auto-pilot and high confidence, delete on YouTube
                if (req.user.autoPilot && analysis.confidence >= 80) {
                    try {
                        await youtubeService.deleteComment(comment.commentId);
                    } catch (deleteError) {
                        console.error('Failed to delete comment:', deleteError.message);
                    }
                }

                spamDetections.push({
                    ...comment,
                    detection: detection.toJSON(),
                    analysis
                });
            } else {
                nonSpam.push(comment);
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
                detections: spamDetections.map(s => ({
                    id: s.detection.id,
                    authorName: s.authorName,
                    text: s.text.substring(0, 100) + (s.text.length > 100 ? '...' : ''),
                    confidence: s.analysis.confidence,
                    status: s.detection.status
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
    scanVideoComments,
    deleteComment
};
