const Loan = require('../models/Loan');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');

exports.applyLoan = async (req, res) => {
  const { type, amount, termMonths, purpose, accountId } = req.body;
  try {
    const interestRates = { personal: 15, home: 10, car: 12, education: 8, business: 14 };
    const loan = await Loan.create({
      user: req.user._id,
      account: accountId,
      type,
      amount,
      interestRate: interestRates[type] || 15,
      termMonths,
      purpose,
    });
    res.status(201).json({ success: true, message: 'Loan application submitted.', loan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getMyLoans = async (req, res) => {
  try {
    const loans = await Loan.find({ user: req.user._id }).sort('-createdAt');
    res.json({ success: true, count: loans.length, loans });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllLoans = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};
    const total = await Loan.countDocuments(query);
    const loans = await Loan.find(query)
      .populate('user', 'firstName lastName email')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));
    res.json({ success: true, total, loans });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.approveLoan = async (req, res) => {
  const { approvedAmount, interestRate, termMonths } = req.body;
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found.' });
    if (loan.status !== 'pending') return res.status(400).json({ success: false, message: 'Loan already processed.' });

    loan.status = 'approved';
    loan.approvedAmount = approvedAmount || loan.amount;
    loan.interestRate = interestRate || loan.interestRate;
    loan.termMonths = termMonths || loan.termMonths;
    loan.approvedBy = req.user._id;
    loan.approvedAt = new Date();
    loan.startDate = new Date();
    loan.endDate = new Date(Date.now() + loan.termMonths * 30 * 24 * 60 * 60 * 1000);
    await loan.save();

    // Disburse loan to account
    if (loan.account) {
      const account = await Account.findById(loan.account);
      if (account) {
        account.balance += loan.approvedAmount;
        await account.save();
        await Transaction.create({
          toAccount: loan.account,
          type: 'deposit',
          amount: loan.approvedAmount,
          description: `Loan disbursement - ${loan.type} loan`,
          balanceAfter: account.balance,
          initiatedBy: req.user._id,
        });
      }
    }

    res.json({ success: true, message: 'Loan approved and disbursed.', loan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.rejectLoan = async (req, res) => {
  try {
    const loan = await Loan.findByIdAndUpdate(req.params.id, { status: 'rejected', approvedBy: req.user._id }, { new: true });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found.' });
    res.json({ success: true, message: 'Loan rejected.', loan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.repayLoan = async (req, res) => {
  const { amount, accountId } = req.body;
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan || loan.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ success: false, message: 'Loan not found.' });
    }
    if (loan.status !== 'active' && loan.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Loan is not active.' });
    }

    const account = await Account.findById(accountId);
    if (!account || account.balance < amount) {
      return res.status(400).json({ success: false, message: 'Insufficient balance.' });
    }

    account.balance -= amount;
    loan.paidAmount += amount;
    loan.remainingAmount = loan.totalPayable - loan.paidAmount;
    if (loan.remainingAmount <= 0) loan.status = 'completed';
    else loan.status = 'active';

    await account.save();
    await loan.save();

    await Transaction.create({
      fromAccount: accountId,
      type: 'payment',
      amount,
      description: `Loan repayment - ${loan.type}`,
      balanceAfter: account.balance,
      initiatedBy: req.user._id,
    });

    res.json({ success: true, message: 'Loan repayment successful.', remainingAmount: loan.remainingAmount, loan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
