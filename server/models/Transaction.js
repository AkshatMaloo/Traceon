const mongoose = require('mongoose');

const STATUSES = ['completed', 'flagged', 'approved', 'rejected'];

const transactionSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    amount: { type: Number, required: true, min: 1 },
    note: { type: String, trim: true, maxlength: 120, default: '' },
    status: { type: String, enum: STATUSES, required: true },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    riskReasons: [String],
    reviewedAt: Date,
  },
  { timestamps: true }
);

// Speeds up the "how many recent transfers?" rule and the status filter.
transactionSchema.index({ from: 1, createdAt: -1 });
transactionSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
module.exports.STATUSES = STATUSES;
