const express = require('express');
const {
    getDetections,
    getDetection,
    updateDetection,
    deleteDetection,
    bulkUpdateDetections
} = require('../controllers/detectionController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
    .get(getDetections);

router.route('/bulk')
    .patch(bulkUpdateDetections);

router.route('/:id')
    .get(getDetection)
    .patch(updateDetection)
    .delete(deleteDetection);

module.exports = router;
