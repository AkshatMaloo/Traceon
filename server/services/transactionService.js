const mongoose = require('mongoose');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const ApiError = require('../utils/ApiError');
const { assessRisk } = require('./fraudService');

// Debits one account and credits the other. Must run inside a DB transaction,
// so if any step fails MongoDB undoes all of them.
async function moveMoney({ from, to, amount }, session) {
  // The balance check and the debit are one atomic step, so two transfers at
  // the same moment cannot both spend the same money.
  const sender = await Account.findOneAndUpdate(
    { _id: from, balance: { $gte: amount } },
    { $inc: { balance: -amount } },
    { session }
  );
  if (!sender) throw new ApiError(409, 'Insufficient balance');

  const receiver = await Account.findOneAndUpdate(
    { _id: to },
    { $inc: { balance: amount } },
    { session }
  );
  if (!receiver) throw new ApiError(404, 'Receiver account not found');
}

function validateTransfer({ from, to, amount, note }) {
  if (!mongoose.isObjectIdOrHexString(from) || !mongoose.isObjectIdOrHexString(to)) {
    throw new ApiError(400, 'Select a valid sender and receiver');
  }
  if (from === to) throw new ApiError(400, 'Sender and receiver must be different');
  if (!Number.isSafeInteger(amount) || amount < 1) {
    throw new ApiError(400, 'Amount must be a whole number of at least 1');
  }
  if (note !== undefined && typeof note !== 'string') {
    throw new ApiError(400, 'Note must be text');
  }
}

async function createTransfer(input) {
  validateTransfer(input);
  const { from, to, amount, note } = input;

  const [sender, receiver] = await Promise.all([
    Account.findById(from),
    Account.findById(to),
  ]);
  if (!sender) throw new ApiError(404, 'Sender account not found');
  if (!receiver) throw new ApiError(404, 'Receiver account not found');
  if (sender.balance < amount) throw new ApiError(409, 'Insufficient balance');

  const { riskScore, riskReasons, isFlagged } = await assessRisk({ sender, amount });
  const details = { from, to, amount, note, riskScore, riskReasons };

  // Risky: save it for review. No money moves yet.
  if (isFlagged) return Transaction.create({ ...details, status: 'flagged' });

  // Safe: move the money and save the record together.
  return mongoose.connection.transaction(async (session) => {
    await moveMoney(details, session);
    const [saved] = await Transaction.create([{ ...details, status: 'completed' }], { session });
    return saved;
  });
}

async function reviewTransfer(id, decision) {
  if (!mongoose.isObjectIdOrHexString(id)) throw new ApiError(400, 'Invalid transaction id');
  if (!['approved', 'rejected'].includes(decision)) {
    throw new ApiError(400, 'Decision must be "approved" or "rejected"');
  }

  return mongoose.connection.transaction(async (session) => {
    // Matching on "flagged" means a transfer can be reviewed only once.
    const transfer = await Transaction.findOneAndUpdate(
      { _id: id, status: 'flagged' },
      { status: decision, reviewedAt: new Date() },
      { session, returnDocument: 'after' }
    );
    if (!transfer) throw new ApiError(409, 'Transaction not found or already reviewed');

    if (decision === 'approved') await moveMoney(transfer, session);
    return transfer;
  });
}

module.exports = { createTransfer, reviewTransfer };
