import { useState } from 'react';
import { api } from '../api';
import Message from '../components/Message';
import { formatRupees } from '../format';
import { useApi } from '../hooks/useApi';

const EMPTY_FORM = { from: '', to: '', amount: '', note: '' };

export default function Transfer() {
  const { data: accounts, error: loadError, reload } = useApi('/accounts');
  const [form, setForm] = useState(EMPTY_FORM);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // One handler for every field: the input's name says which value to change.
  const handleChange = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setResult(null);
    setError('');
    try {
      const transfer = await api('/transactions', {
        method: 'POST',
        body: { ...form, amount: Number(form.amount) },
      });
      setResult(transfer);
      setForm(EMPTY_FORM);
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (loadError) return <Message type="error">{loadError}</Message>;
  if (!accounts) return <p className="empty">Loading…</p>;

  const receivers = accounts.filter((a) => a._id !== form.from);

  return (
    <>
      <h1>New transfer</h1>

      <form className="form" onSubmit={handleSubmit}>
        <label>
          From
          <select name="from" value={form.from} onChange={handleChange} required>
            <option value="">Select sender</option>
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>
                {a.holderName} ({formatRupees(a.balance)})
              </option>
            ))}
          </select>
        </label>
        <label>
          To
          <select name="to" value={form.to} onChange={handleChange} required>
            <option value="">Select receiver</option>
            {receivers.map((a) => (
              <option key={a._id} value={a._id}>
                {a.holderName} ({a.accountNumber})
              </option>
            ))}
          </select>
        </label>
        <label>
          Amount (₹)
          <input
            type="number"
            name="amount"
            value={form.amount}
            onChange={handleChange}
            min="1"
            step="1"
            required
          />
        </label>
        <label>
          Note (optional)
          <input name="note" value={form.note} onChange={handleChange} maxLength={120} />
        </label>
        <button disabled={sending}>{sending ? 'Checking…' : 'Send money'}</button>
      </form>

      <Message type="error">{error}</Message>
      {result?.status === 'completed' && (
        <Message type="success">{formatRupees(result.amount)} sent. No risk found.</Message>
      )}
      {result?.status === 'flagged' && (
        <Message type="warning">
          <strong>
            {formatRupees(result.amount)} is on hold. Risk score {result.riskScore}.
          </strong>
          <ul>
            {result.riskReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          No money has moved. A reviewer must approve it first.
        </Message>
      )}
    </>
  );
}
