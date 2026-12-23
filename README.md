# Traceon

Traceon is a transaction risk monitor built with the MERN stack. It checks every transfer against fraud rules, completes the safe ones, and holds the risky ones until a reviewer approves or rejects them.

**Problem it solves:** small finance teams and co-operative societies often look for suspicious transfers by hand, after the money has already moved. Traceon stops a risky transfer before any money moves and shows why it was stopped.

> This is a simulation with demo data. It does not connect to real banks or move real money.

## Features

- Create accounts with an opening balance
- Transfer money between accounts, with validation and a balance check
- Score every transfer from 0 to 100 using four fraud rules
- Hold transfers that score 50 or more, and show the reasons
- Approve or reject held transfers
- Dashboard with totals, held transfers and a status filter

### Fraud rules

Each matching rule adds 50 points, up to a maximum of 100.

| Rule | A transfer matches when |
|---|---|
| Large amount | The amount is Rs 50,000 or more |
| Velocity | The sender already made 3 or more transfers in the last 10 minutes |
| Night transfer | The amount is Rs 10,000 or more, between 11 PM and 5 AM India time |
| New account | The amount is Rs 10,000 or more, and the sender's account is under 24 hours old |

## Screenshots

### Dashboard
![Dashboard](docs/dashboard.png)

### Accounts
![Accounts page](docs/accounts.png)

### New transfer
![New transfer form](docs/transfer.png)

### Test results
![Jest test results](docs/tests.png)

## Technologies

- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas, Mongoose
- **Testing:** Jest
- **AI tools:** Code0 (CodeZero) VS Code extension, Claude

## Architecture

```
React pages  ->  Express routes  ->  Services  ->  Mongoose models  ->  MongoDB Atlas
```

```
Traceon/
├── client/src/
│   ├── pages/          Dashboard, Accounts, Transfer, Review
│   ├── components/     Shared table and message box
│   ├── hooks/          useApi: loads and reloads data
│   └── api.js          All requests and error handling
└── server/
    ├── routes/         API endpoints
    ├── services/       Fraud rules and money movement
    ├── models/         Account and Transaction schemas
    ├── middleware/     Error handling
    ├── tests/          Jest tests
    └── seed.js         Adds demo accounts
```

### How a transfer works

1. The API validates the accounts, the amount and the sender's balance.
2. `fraudService.js` runs the rules and returns a score with reasons.
3. If the score is below 50, the debit, the credit and the transaction record are saved in one MongoDB transaction.
4. If the score is 50 or more, the transfer is saved as `flagged` and no money moves.
5. When a reviewer approves it, the balance is checked again and the money moves. When a reviewer rejects it, only the status changes.

### API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check that the server is running |
| GET | `/api/accounts` | List accounts |
| POST | `/api/accounts` | Create an account |
| GET | `/api/transactions?status=flagged` | List the latest 100 transactions, with an optional status filter |
| POST | `/api/transactions` | Make a transfer |
| PATCH | `/api/transactions/:id/review` | Approve or reject a held transfer |
| GET | `/api/dashboard` | Dashboard totals |

## Setup

You need a recent LTS version of Node.js and a free MongoDB Atlas cluster. A local MongoDB also works if it runs as a replica set, because transfers use MongoDB transactions.

**1. Clone the project**

```bash
git clone https://github.com/AkshatMaloo/Traceon.git
cd Traceon
```

**2. Install the packages**

```bash
cd server
npm install
cd ../client
npm install
```

**3. Add the environment file**

Copy `server/.env.example` to `server/.env` and add your own MongoDB connection string:

```
PORT=5000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/traceon
CLIENT_URL=http://localhost:5173
```

**4. Add the demo accounts**

```bash
cd ../server
npm run seed
```

## Run the application

Use two terminals.

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Open http://localhost:5173

## Testing

```bash
cd server
npm test
```

Six Jest tests cover the fraud rules, including the exact limits: 49,999 and 50,000, 10:59 PM and 11:00 PM, 4:59 AM and 5:00 AM, and 23 and 24 hours.

I also tested these workflows by hand against MongoDB Atlas:

| Workflow | Result |
|---|---|
| Safe transfer | Money moved and both balances changed |
| Rs 60,000 transfer | Held, and no money moved |
| Approve a held transfer | Rs 60,000 moved once |
| Reject a held transfer | Balances did not change |
| Total of all balances | Stayed at Rs 2,60,000 after every transfer |

## AI development experience

I used two AI tools. **Claude** helped me choose the idea and wrote the base code for the Express API and the React pages, along with a draft of this README. I used **Code0** inside VS Code to extend that base with new fraud rules and automated tests. I read each Code0 change before allowing it and tested it before committing.

### Tasks done with Code0

**1. Night transfer rule**

- **How Code0 helped:** it wrote a helper that reads the hour in India time, so the rule also works on a server running in UTC.
- **What I verified:** I tested both edges of the time window and the amount limit. Every result came back `false`. I searched the file and found that Code0 had added the helper but not the rule, although its message said both were done.
- **Outcome:** I asked it to add the missing rule, and it then appeared in the file diff. The time limits are now covered by automated tests.

**2. New account rule**

- **How Code0 helped:** it added the constants and the rule using the sender's `createdAt` date.
- **What I verified:** the first version compared the amount with a value calculated from the 24-hour time limit, which made the limit Rs 86,400 instead of Rs 10,000. This was corrected before I committed it.
- **Outcome:** the rule uses its own `NEW_ACCOUNT_MIN_AMOUNT` constant. I also saw it work in the app, where a Rs 60,000 transfer from a new account scored 100.

**3. Automated tests**

- **How Code0 helped:** it wrote the Jest tests for all four rules from the cases I gave it.
- **What I verified:** I ran the tests myself and checked that they cover the values on both sides of each limit. The tests passed, but a review of the file with Claude showed that two comments gave the wrong India time: 17:30 UTC is 11:00 PM in India, not 10:30 PM.
- **Outcome:** the comments were corrected with Code0, and all six tests pass.

**What I learned:** an AI tool can say a change is complete when it is not. Reading the diff and running a test showed me what had really changed.

## Known limitations

- There is no login, so anyone who can open the app can also review transfers.
- Amounts are whole rupees only.
- The rules use fixed limits and do not learn from past data.
- A held transfer does not reserve the money. If the balance is too low at approval, the approval fails.
- Several transfers sent at the same instant could be counted before the velocity rule sees them all.
- The automated tests cover the fraud rules. The API and the pages were tested by hand.

## Future scope

- Login with separate user and reviewer roles
- Live alerts for held transfers
- Machine learning based anomaly detection
- A network graph to find linked suspicious accounts

## Author

Akshat Maloo
