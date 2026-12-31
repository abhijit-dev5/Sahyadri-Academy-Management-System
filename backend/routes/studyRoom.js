const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/studyRoomController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/attendance/today', ctrl.todayAttendance);
router.get('/attendance/:studentId', ctrl.memberHistory);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.post('/attendance', ctrl.markAttendance);

module.exports = router;
