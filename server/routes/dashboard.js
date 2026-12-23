const express = require('express');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');

const router = express.Router();

// GET /api/dashboard
router.get('/', async (req, res) => {
  const [accounts, transactions, flagged, moved] = await Promise.all([
    Account.countDocuments(),
    Transaction.countDocuments(),
    Transaction.countDocuments({ status: 'flagged' }),
    Transaction.aggregate([
      { $match: { status: { $in: ['completed', 'approved'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  res.json({ accounts, transactions, flagged, amountMoved: moved[0]?.total ?? 0 });
});

module.exports = router;
