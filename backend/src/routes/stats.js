const express = require('express');
const { getStats, getTimeline } = require('../controllers/statsController');
const { analyzeComment, batchAnalyzeComments } = require('../controllers/scanController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

// Dashboard stats
router.get('/', getStats);
router.get('/timeline', getTimeline);

// Scan/analyze endpoints
router.post('/scan', analyzeComment);
router.post('/scan/batch', batchAnalyzeComments);

module.exports = router;
