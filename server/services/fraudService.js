const Transaction = require('../models/Transaction');

const FLAG_THRESHOLD = 50; // a score of 50 or more holds the transfer

const LARGE_AMOUNT = 50000;
const VELOCITY_LIMIT = 3;
const VELOCITY_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const NIGHT_AMOUNT = 10000;
const NIGHT_START_HOUR = 23; // 11 PM India time
const NIGHT_END_HOUR = 5; // 5 AM India time
const NEW_ACCOUNT_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const NEW_ACCOUNT_MIN_AMOUNT = 10000; // Rs 10,000 or more for new-account rule

// Read the hour in Asia/Kolkata, not the server's own zone, so the overnight
// window stays correct on a server running in UTC. Hour 24 (midnight) becomes 0.
const kolkataHourFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  hour12: false,
});

const kolkataHour = (date) => Number(kolkataHourFormatter.format(date)) % 24;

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
  {
    score: 50,
    reason: `Transfer of Rs ${NIGHT_AMOUNT} or more made between 11 PM and 5 AM India time`,
    check: ({ amount, now }) => amount >= NIGHT_AMOUNT && (kolkataHour(now) >= NIGHT_START_HOUR || kolkataHour(now) < NIGHT_END_HOUR),
  },
  {
    score: 50,
    reason: `New account (less than 24 hours old) transferring Rs ${NEW_ACCOUNT_MIN_AMOUNT} or more`,
    check: ({ amount, sender, now }) => amount >= NEW_ACCOUNT_MIN_AMOUNT && now - sender.createdAt < NEW_ACCOUNT_AGE_MS,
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
