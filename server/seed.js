// Adds demo accounts. Run with: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Account = require('./models/Account');

const demoAccounts = [
  { accountNumber: 'TR1000000001', holderName: 'Demo User A', balance: 200000 },
  { accountNumber: 'TR1000000002', holderName: 'Demo User B', balance: 50000 },
  { accountNumber: 'TR1000000003', holderName: 'Demo User C', balance: 10000 },
];

async function seed() {
  await connectDB();
  if (await Account.exists({ accountNumber: demoAccounts[0].accountNumber })) {
    console.log('Demo accounts already exist');
  } else {
    await Account.create(demoAccounts);
    console.log('Demo accounts added');
  }
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
