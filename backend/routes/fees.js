const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/feesController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/payments', ctrl.payments);
router.get('/receipt/:id', ctrl.receipt);
router.post('/payment', ctrl.addPayment);
router.put('/:id', ctrl.updateFee);

module.exports = router;
