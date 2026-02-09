const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
    initiateAuth,
    handleCallback,
    getChannel,
    getVideos,
    getComments,
    scanVideoComments,
    deleteComment
} = require('../controllers/youtubeController');

// OAuth flow
router.get('/auth', protect, initiateAuth);
router.get('/callback', handleCallback); // No auth - callback from Google

// Channel info
router.get('/channel', protect, getChannel);

// Videos
router.get('/videos', protect, getVideos);

// Comments
router.get('/comments/:videoId', protect, getComments);
router.delete('/comments/:commentId', protect, deleteComment);

// Scan
router.post('/scan/:videoId', protect, scanVideoComments);

module.exports = router;
