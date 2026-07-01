const { google } = require('googleapis');

class YouTubeService {
    constructor() {
        this.oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            process.env.GOOGLE_REDIRECT_URI
        );
    }

    /**
     * Generate OAuth2 authorization URL
     */
    getAuthUrl() {
        const scopes = [
            'https://www.googleapis.com/auth/youtube.readonly',
            'https://www.googleapis.com/auth/youtube.force-ssl'
        ];

        return this.oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            prompt: 'consent'
        });
    }

    /**
     * Exchange authorization code for tokens
     */
    async getTokens(code) {
        const { tokens } = await this.oauth2Client.getToken(code);
        return tokens;
    }

    /**
     * Set credentials for API calls
     */
    setCredentials(tokens) {
        this.oauth2Client.setCredentials(tokens);
    }

    /**
     * Refresh access token if expired
     */
    async refreshAccessToken(refreshToken) {
        this.oauth2Client.setCredentials({ refresh_token: refreshToken });
        const { credentials } = await this.oauth2Client.refreshAccessToken();
        return credentials;
    }

    /**
     * Get YouTube API client
     */
    getYouTube() {
        return google.youtube({
            version: 'v3',
            auth: this.oauth2Client
        });
    }

    /**
     * Get authenticated user's channel info
     */
    async getChannelInfo() {
        const youtube = this.getYouTube();
        const response = await youtube.channels.list({
            part: 'snippet,contentDetails,statistics',
            mine: true
        });
        return response.data.items?.[0] || null;
    }

    /**
     * Get videos from a channel
     * @param {string} channelId 
     * @param {number} maxResults 
     * @param {string} pageToken 
     */
    async getVideos(channelId, maxResults = 20, pageToken = null) {
        const youtube = this.getYouTube();

        // First get the uploads playlist ID
        const channelResponse = await youtube.channels.list({
            part: 'contentDetails',
            id: channelId
        });

        const uploadsPlaylistId = channelResponse.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;

        if (!uploadsPlaylistId) {
            throw new Error('Could not find uploads playlist');
        }

        // Get videos from uploads playlist
        const params = {
            part: 'snippet,contentDetails',
            playlistId: uploadsPlaylistId,
            maxResults
        };

        if (pageToken) {
            params.pageToken = pageToken;
        }

        const response = await youtube.playlistItems.list(params);

        return {
            videos: response.data.items.map(item => ({
                videoId: item.contentDetails.videoId,
                title: item.snippet.title,
                description: item.snippet.description,
                thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
                publishedAt: item.snippet.publishedAt
            })),
            nextPageToken: response.data.nextPageToken,
            totalResults: response.data.pageInfo.totalResults
        };
    }

    /**
     * Get comments for a video
     * @param {string} videoId 
     * @param {number} maxResults 
     * @param {string} pageToken 
     */
    async getComments(videoId, maxResults = 100, pageToken = null) {
        const youtube = this.getYouTube();

        const params = {
            part: 'snippet',
            videoId,
            maxResults,
            order: 'time'
        };

        if (pageToken) {
            params.pageToken = pageToken;
        }

        const response = await youtube.commentThreads.list(params);

        return {
            comments: response.data.items.map(item => {
                const comment = item.snippet.topLevelComment.snippet;
                return {
                    commentId: item.snippet.topLevelComment.id,
                    authorName: comment.authorDisplayName,
                    authorAvatar: comment.authorProfileImageUrl,
                    text: comment.textOriginal,
                    publishedAt: comment.publishedAt,
                    likeCount: comment.likeCount
                };
            }),
            nextPageToken: response.data.nextPageToken,
            totalResults: response.data.pageInfo?.totalResults
        };
    }

    /**
     * Delete a comment (requires youtube.force-ssl scope)
     * @param {string} commentId 
     */
    async deleteComment(commentId) {
        const youtube = this.getYouTube();
        // Using setModerationStatus('rejected') is the official way for channel owners 
        // to hide/remove comments from others, avoiding 'invalid input' errors.
        await youtube.comments.setModerationStatus({
            id: commentId,
            moderationStatus: 'rejected'
        });
        return true;
    }

    /**
     * Mark a comment as spam 
     * @param {string} commentId 
     */
    async markAsSpam(commentId) {
        const youtube = this.getYouTube();
        await youtube.comments.markAsSpam({ id: commentId });
        return true;
    }

    /**
     * Ban a user (hide their comments)
     * @param {string} channelId - Your channel ID
     * @param {string} commentId - Comment ID of the user to ban
     */
    async banUser(channelId, commentId) {
        const youtube = this.getYouTube();
        await youtube.comments.setModerationStatus({
            id: commentId,
            moderationStatus: 'rejected',
            banAuthor: true
        });
        return true;
    }

    /**
     * Get all comments for a video (handles pagination)
     * @param {string} videoId 
     * @param {number} limit - Maximum comments to fetch
     */
    async getAllComments(videoId, limit = 500) {
        let allComments = [];
        let pageToken = null;

        while (allComments.length < limit) {
            const { comments, nextPageToken } = await this.getComments(
                videoId,
                Math.min(100, limit - allComments.length),
                pageToken
            );

            allComments = allComments.concat(comments);

            if (!nextPageToken) break;
            pageToken = nextPageToken;
        }

        return allComments;
    }
}

module.exports = new YouTubeService();
