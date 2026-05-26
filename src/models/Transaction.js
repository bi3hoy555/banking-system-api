const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  fromAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  toAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  type: {
    type: String,
    enum: ['deposit', 'withdrawal', 'transfer', 'payment', 'refund', 'interest'],
    required: true,
  },
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, default: 'EGP' },
  status: { type: String, enum: ['pending', 'completed', 'failed', 'reversed'], default: 'completed' },
  description: { type: String },
  reference: { type: String, unique: true },
  balanceAfter: { type: Number }, // balance of fromAccount after transaction
  initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  fee: { type: Number, default: 0 },
}, { timestamps: true });

// Auto-generate reference
transactionSchema.pre('save', function (next) {
  if (this.isNew) {
    this.reference = `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;
  }
  next();
});

module.exports = mongoose.model('Transaction', transactionSchema);
