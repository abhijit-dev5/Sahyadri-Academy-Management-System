const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/history', ctrl.history);
router.get('/batch', ctrl.getBatchAttendance);
router.post('/save', ctrl.save);

module.exports = router;
