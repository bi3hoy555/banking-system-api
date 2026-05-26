const express = require('express');
const router = express.Router();
const { applyLoan, getMyLoans, getAllLoans, approveLoan, rejectLoan, repayLoan } = require('../controllers/loanController');
const { protect, authorize } = require('../middleware/auth');

router.post('/apply', protect, applyLoan);
router.get('/my', protect, getMyLoans);
router.get('/', protect, authorize('admin', 'manager'), getAllLoans);
router.put('/:id/approve', protect, authorize('admin', 'manager'), approveLoan);
router.put('/:id/reject', protect, authorize('admin', 'manager'), rejectLoan);
router.post('/:id/repay', protect, repayLoan);

module.exports = router;
