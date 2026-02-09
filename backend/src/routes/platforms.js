const express = require('express');
const {
    getPlatforms,
    connectYouTube,
    disconnectPlatform,
    togglePlatform
} = require('../controllers/platformController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
    .get(getPlatforms);

router.post('/youtube', connectYouTube);

router.route('/:id')
    .delete(disconnectPlatform);

router.patch('/:id/toggle', togglePlatform);

module.exports = router;
