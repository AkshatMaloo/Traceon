const express = require('express');
const Transaction = require('../models/Transaction');
const ApiError = require('../utils/ApiError');
const { createTransfer, reviewTransfer } = require('../services/transactionService');

const router = express.Router();

// GET /api/transactions?status=flagged
router.get('/', async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && !Transaction.STATUSES.includes(status)) {
    throw new ApiError(400, 'Unknown status');
  }

  const transactions = await Transaction.find(status ? { status } : {})
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('from to', 'holderName accountNumber');
  res.json(transactions);
});

// POST /api/transactions
router.post('/', async (req, res) => {
  res.status(201).json(await createTransfer(req.body ?? {}));
});

// PATCH /api/transactions/:id/review
router.patch('/:id/review', async (req, res) => {
  res.json(await reviewTransfer(req.params.id, req.body?.decision));
});

module.exports = router;
