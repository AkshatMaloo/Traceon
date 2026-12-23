const { randomInt } = require('crypto');
const express = require('express');
const Account = require('../models/Account');

const router = express.Router();

// GET /api/accounts
router.get('/', async (req, res) => {
  res.json(await Account.find().sort({ createdAt: -1 }));
});

// POST /api/accounts
router.post('/', async (req, res) => {
  const { holderName, balance } = req.body ?? {};
  const account = await Account.create({
    accountNumber: `TR${randomInt(10 ** 9, 10 ** 10)}`,
    holderName,
    balance,
  });
  res.status(201).json(account);
});

module.exports = router;
