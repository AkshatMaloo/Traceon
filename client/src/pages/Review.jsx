import { useState } from 'react';
import { api } from '../api';
import Message from '../components/Message';
import { formatDate, formatRupees } from '../format';
import { useApi } from '../hooks/useApi';

export default function Review() {
  const { data: transfers, error: loadError, reload } = useApi('/transactions?status=flagged');
  const [message, setMessage] = useState(null);
  const [busyId, setBusyId] = useState('');

  async function review(transfer, decision) {
    setBusyId(transfer._id);
    setMessage(null);
    try {
      await api(`/transactions/${transfer._id}/review`, { method: 'PATCH', body: { decision } });
      setMessage({ type: 'success', text: `${formatRupees(transfer.amount)} transfer ${decision}` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
    await reload();
    setBusyId('');
  }

  return (
    <>
      <h1>Review held transfers</h1>
      <Message type={message?.type}>{message?.text}</Message>
      <Message type="error">{loadError}</Message>

      {!transfers && !loadError && <p className="empty">Loading…</p>}
      {transfers?.length === 0 && <p className="empty">Nothing to review. Risky transfers appear here.</p>}

      <ul className="review-list">
        {transfers?.map((t) => (
          <li key={t._id}>
            <div>
              <p className="review-amount">{formatRupees(t.amount)}</p>
              <p>
                {t.from?.holderName ?? 'Deleted account'} to {t.to?.holderName ?? 'Deleted account'}
              </p>
              <p className="muted">
                {formatDate(t.createdAt)}
                {t.note && ` · ${t.note}`}
              </p>
            </div>
            <div>
              <p>
                <strong>Risk score {t.riskScore}</strong>
              </p>
              <ul className="reasons">
                {t.riskReasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
            <div className="actions">
              <button disabled={busyId !== ''} onClick={() => review(t, 'approved')}>
                Approve
              </button>
              <button
                className="button-danger"
                disabled={busyId !== ''}
                onClick={() => review(t, 'rejected')}
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
