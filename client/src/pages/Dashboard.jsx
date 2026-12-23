import { useState } from 'react';
import Message from '../components/Message';
import TransactionTable from '../components/TransactionTable';
import { formatRupees } from '../format';
import { useApi } from '../hooks/useApi';

const FILTERS = ['all', 'completed', 'flagged', 'approved', 'rejected'];

export default function Dashboard({ onReview }) {
  const stats = useApi('/dashboard');
  const transactions = useApi('/transactions');
  const [filter, setFilter] = useState('all');

  const error = stats.error || transactions.error;
  if (error) return <Message type="error">{error}</Message>;
  if (!stats.data || !transactions.data) return <p className="empty">Loading…</p>;

  const { accounts, transactions: total, flagged, amountMoved } = stats.data;
  const visible = transactions.data.filter((t) => filter === 'all' || t.status === filter);

  return (
    <>
      <h1>Dashboard</h1>

      <section className={flagged > 0 ? 'hold hold-active' : 'hold'}>
        <p>
          <strong>{flagged}</strong> {flagged === 1 ? 'transfer' : 'transfers'} waiting for review
        </p>
        {flagged > 0 && <button onClick={onReview}>Review now</button>}
      </section>

      <dl className="stats">
        <div>
          <dt>Accounts</dt>
          <dd>{accounts}</dd>
        </div>
        <div>
          <dt>Transactions</dt>
          <dd>{total}</dd>
        </div>
        <div>
          <dt>Money moved</dt>
          <dd>{formatRupees(amountMoved)}</dd>
        </div>
      </dl>

      <div className="section-head">
        <h2>Latest transactions</h2>
        <label className="inline">
          Status
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {FILTERS.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>
      <TransactionTable transactions={visible} />
    </>
  );
}
