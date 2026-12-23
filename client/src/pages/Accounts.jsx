import { useState } from 'react';
import { api } from '../api';
import Message from '../components/Message';
import { formatRupees } from '../format';
import { useApi } from '../hooks/useApi';

export default function Accounts() {
  const { data: accounts, error: loadError, reload } = useApi('/accounts');
  const [holderName, setHolderName] = useState('');
  const [balance, setBalance] = useState('');
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const account = await api('/accounts', {
        method: 'POST',
        body: { holderName, balance: Number(balance) },
      });
      setMessage({ type: 'success', text: `Account ${account.accountNumber} created` });
      setHolderName('');
      setBalance('');
      await reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1>Accounts</h1>

      <form className="form form-row" onSubmit={handleSubmit}>
        <label>
          Holder name
          <input
            value={holderName}
            onChange={(e) => setHolderName(e.target.value)}
            minLength={2}
            maxLength={60}
            required
          />
        </label>
        <label>
          Opening balance (₹)
          <input
            type="number"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            min="0"
            step="1"
            required
          />
        </label>
        <button disabled={saving}>{saving ? 'Creating…' : 'Create account'}</button>
      </form>
      <Message type={message?.type}>{message?.text}</Message>
      <Message type="error">{loadError}</Message>

      {!accounts && !loadError && <p className="empty">Loading…</p>}
      {accounts?.length === 0 && <p className="empty">No accounts yet. Create the first one above.</p>}
      {accounts?.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Holder</th>
                <th>Account number</th>
                <th className="number">Balance</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a._id}>
                  <td>{a.holderName}</td>
                  <td>{a.accountNumber}</td>
                  <td className="number">{formatRupees(a.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
