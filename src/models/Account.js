const mongoose = require('mongoose');

const accountSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  accountNumber: { type: String, unique: true },
  type: { type: String, enum: ['savings', 'checking', 'fixed_deposit', 'loan'], required: true },
  balance: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: 'EGP' },
  status: { type: String, enum: ['active', 'suspended', 'closed'], default: 'active' },
  interestRate: { type: Number, default: 0 },
  pin: { type: String, select: false }, // hashed PIN
  dailyLimit: { type: Number, default: 50000 },
  monthlyLimit: { type: Number, default: 500000 },
}, { timestamps: true });

// Auto-generate account number
accountSchema.pre('save', async function (next) {
  if (this.isNew) {
    const count = await mongoose.model('Account').countDocuments();
    this.accountNumber = `EG${Date.now()}${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Account', accountSchema);
