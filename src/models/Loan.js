const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  account: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  type: { type: String, enum: ['personal', 'home', 'car', 'education', 'business'], required: true },
  amount: { type: Number, required: true },
  approvedAmount: { type: Number },
  interestRate: { type: Number, required: true },
  termMonths: { type: Number, required: true },
  monthlyPayment: { type: Number },
  totalPayable: { type: Number },
  paidAmount: { type: Number, default: 0 },
  remainingAmount: { type: Number },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'active', 'completed', 'defaulted'], default: 'pending' },
  purpose: { type: String },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  startDate: { type: Date },
  endDate: { type: Date },
}, { timestamps: true });

// Calculate monthly payment on save
loanSchema.pre('save', function (next) {
  if (this.isModified('approvedAmount') || this.isModified('interestRate') || this.isModified('termMonths')) {
    const principal = this.approvedAmount || this.amount;
    const monthlyRate = this.interestRate / 100 / 12;
    const n = this.termMonths;
    if (monthlyRate === 0) {
      this.monthlyPayment = principal / n;
    } else {
      this.monthlyPayment = Math.round(principal * monthlyRate * Math.pow(1 + monthlyRate, n) / (Math.pow(1 + monthlyRate, n) - 1));
    }
    this.totalPayable = this.monthlyPayment * n;
    this.remainingAmount = this.totalPayable - this.paidAmount;
  }
  next();
});

module.exports = mongoose.model('Loan', loanSchema);
