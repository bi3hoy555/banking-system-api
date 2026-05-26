const express = require('express');
const router = express.Router();
const { getMyAccounts, getAccount, openAccount, deposit, withdraw, transfer, getTransactionHistory } = require('../controllers/accountController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, getMyAccounts);
router.post('/open', protect, openAccount);
router.get('/:id', protect, getAccount);
router.get('/:accountId/transactions', protect, getTransactionHistory);
router.post('/deposit', protect, authorize('teller', 'admin'), deposit);
router.post('/withdraw', protect, withdraw);
router.post('/transfer', protect, transfer);

module.exports = router;
