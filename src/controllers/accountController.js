const Account = require('../models/Account');
const Transaction = require('../models/Transaction');

exports.getMyAccounts = async (req, res) => {
  try {
    const accounts = await Account.find({ user: req.user._id });
    const totalBalance = accounts.reduce((acc, a) => acc + a.balance, 0);
    res.json({ success: true, totalBalance, accounts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAccount = async (req, res) => {
  try {
    const account = await Account.findById(req.params.id).populate('user', 'fullName email');
    if (!account) return res.status(404).json({ success: false, message: 'Account not found.' });
    if (account.user._id.toString() !== req.user._id.toString() && !['admin', 'teller', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    res.json({ success: true, account });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.openAccount = async (req, res) => {
  try {
    const { type, initialDeposit } = req.body;
    const account = await Account.create({
      user: req.user._id,
      type,
      balance: initialDeposit || 0,
    });

    if (initialDeposit > 0) {
      await Transaction.create({
        toAccount: account._id,
        type: 'deposit',
        amount: initialDeposit,
        description: 'Initial deposit',
        balanceAfter: initialDeposit,
        initiatedBy: req.user._id,
      });
    }

    res.status(201).json({ success: true, message: 'Account opened successfully.', account });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deposit = async (req, res) => {
  const { accountId, amount, description } = req.body;
  try {
    if (amount <= 0) return res.status(400).json({ success: false, message: 'Amount must be positive.' });

    const account = await Account.findById(accountId);
    if (!account || account.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Account not found or inactive.' });
    }

    account.balance += amount;
    await account.save();

    const transaction = await Transaction.create({
      toAccount: accountId,
      type: 'deposit',
      amount,
      description: description || 'Cash deposit',
      balanceAfter: account.balance,
      initiatedBy: req.user._id,
    });

    res.json({ success: true, message: `EGP ${amount} deposited successfully.`, newBalance: account.balance, transaction });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.withdraw = async (req, res) => {
  const { accountId, amount, description } = req.body;
  try {
    if (amount <= 0) return res.status(400).json({ success: false, message: 'Amount must be positive.' });

    const account = await Account.findById(accountId);
    if (!account || account.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Account not found or inactive.' });
    }
    if (account.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    if (account.balance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance.' });
    }
    if (amount > account.dailyLimit) {
      return res.status(400).json({ success: false, message: `Amount exceeds daily limit of EGP ${account.dailyLimit}.` });
    }

    account.balance -= amount;
    await account.save();

    const transaction = await Transaction.create({
      fromAccount: accountId,
      type: 'withdrawal',
      amount,
      description: description || 'Cash withdrawal',
      balanceAfter: account.balance,
      initiatedBy: req.user._id,
    });

    res.json({ success: true, message: `EGP ${amount} withdrawn successfully.`, newBalance: account.balance, transaction });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.transfer = async (req, res) => {
  const { fromAccountId, toAccountNumber, amount, description } = req.body;
  try {
    if (amount <= 0) return res.status(400).json({ success: false, message: 'Amount must be positive.' });

    const fromAccount = await Account.findById(fromAccountId);
    if (!fromAccount || fromAccount.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Source account not found or inactive.' });
    }
    if (fromAccount.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }
    if (fromAccount.balance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance.' });
    }

    const toAccount = await Account.findOne({ accountNumber: toAccountNumber });
    if (!toAccount || toAccount.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Destination account not found or inactive.' });
    }
    if (fromAccount.accountNumber === toAccountNumber) {
      return res.status(400).json({ success: false, message: 'Cannot transfer to the same account.' });
    }

    // Transfer fee: 0.5% for external, free for same user
    const isSameUser = fromAccount.user.toString() === toAccount.user.toString();
    const fee = isSameUser ? 0 : Math.round(amount * 0.005);
    const totalDeducted = amount + fee;

    if (fromAccount.balance < totalDeducted) {
      return res.status(400).json({ success: false, message: `Insufficient balance. Total with fee: EGP ${totalDeducted}` });
    }

    fromAccount.balance -= totalDeducted;
    toAccount.balance += amount;

    await fromAccount.save();
    await toAccount.save();

    const transaction = await Transaction.create({
      fromAccount: fromAccountId,
      toAccount: toAccount._id,
      type: 'transfer',
      amount,
      fee,
      description: description || 'Bank transfer',
      balanceAfter: fromAccount.balance,
      initiatedBy: req.user._id,
    });

    res.json({
      success: true,
      message: `EGP ${amount} transferred successfully.${fee > 0 ? ` (Fee: EGP ${fee})` : ''}`,
      newBalance: fromAccount.balance,
      transaction,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getTransactionHistory = async (req, res) => {
  try {
    const account = await Account.findById(req.params.accountId);
    if (!account) return res.status(404).json({ success: false, message: 'Account not found.' });
    if (account.user.toString() !== req.user._id.toString() && !['admin', 'teller'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const { page = 1, limit = 20, type } = req.query;
    const query = { $or: [{ fromAccount: account._id }, { toAccount: account._id }] };
    if (type) query.type = type;

    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, total, transactions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
