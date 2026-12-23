import { formatDate, formatRupees } from '../format';

export default function TransactionTable({ transactions }) {
  if (transactions.length === 0) return <p className="empty">No transactions to show.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>From</th>
            <th>To</th>
            <th className="number">Amount</th>
            <th className="number">Risk</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t._id}>
              <td>{formatDate(t.createdAt)}</td>
              <td>{t.from?.holderName ?? 'Deleted account'}</td>
              <td>{t.to?.holderName ?? 'Deleted account'}</td>
              <td className="number">{formatRupees(t.amount)}</td>
              <td className="number">{t.riskScore}</td>
              <td>
                <span className={`status status-${t.status}`}>{t.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
