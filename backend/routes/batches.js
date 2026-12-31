const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/batchesController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/:id/students', ctrl.getStudents);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.post('/enroll', ctrl.enroll);
router.delete('/enroll/:id', ctrl.removeEnrollment);

module.exports = router;
