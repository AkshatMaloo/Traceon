const Transaction = require('../models/Transaction');

const FLAG_THRESHOLD = 50; // a score of 50 or more holds the transfer

const LARGE_AMOUNT = 50000;
const VELOCITY_LIMIT = 3;
const VELOCITY_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

// Each rule gets the same details and returns true when it looks risky.
// To add a rule, add one more object to this list.
const rules = [
  {
    score: 50,
    reason: `Amount is Rs ${LARGE_AMOUNT} or more`,
    check: ({ amount }) => amount >= LARGE_AMOUNT,
  },
  {
    score: 50,
    reason: `${VELOCITY_LIMIT} or more transfers in the last 10 minutes`,
    check: ({ recentCount }) => recentCount >= VELOCITY_LIMIT,
  },
];

// Pure function: no database, so it is easy to test.
function scoreTransfer(details) {
  const matched = rules.filter((rule) => rule.check(details));
  const total = matched.reduce((sum, rule) => sum + rule.score, 0);
  const riskScore = Math.min(total, 100);

  return {
    riskScore,
    riskReasons: matched.map((rule) => rule.reason),
    isFlagged: riskScore >= FLAG_THRESHOLD,
  };
}

// Collects what the rules need from the database, then scores the transfer.
async function assessRisk({ sender, amount, now = new Date() }) {
  const recentCount = await Transaction.countDocuments({
    from: sender._id,
    createdAt: { $gte: new Date(now.getTime() - VELOCITY_WINDOW_MS) },
  });

  return scoreTransfer({ amount, recentCount, sender, now });
}

module.exports = { assessRisk, scoreTransfer };
