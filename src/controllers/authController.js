const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Account = require('../models/Account');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

exports.register = async (req, res) => {
  const { firstName, lastName, email, password, phone, nationalId, dateOfBirth, address, accountType } = req.body;
  try {
    if (await User.findOne({ $or: [{ email }, { nationalId }] })) {
      return res.status(400).json({ success: false, message: 'Email or National ID already registered.' });
    }
    const user = await User.create({ firstName, lastName, email, password, phone, nationalId, dateOfBirth, address });

    // Auto-create a default account
    const account = await Account.create({
      user: user._id,
      type: accountType || 'savings',
      balance: 0,
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token: generateToken(user._id),
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
      account: { accountNumber: account.accountNumber, type: account.type, balance: account.balance },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    if (!user.isActive) return res.status(403).json({ success: false, message: 'Account is suspended.' });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      token: generateToken(user._id),
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, lastLogin: user.lastLogin },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getMe = async (req, res) => {
  const user = req.user;
  const accounts = await Account.find({ user: user._id, status: 'active' });
  res.json({ success: true, user, accounts });
};
