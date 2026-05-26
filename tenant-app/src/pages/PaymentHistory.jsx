import { useState, useEffect } from 'react';
import api from '../services/api';

export default function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/payments')
      .then(({ data }) => setPayments(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Payment History</h1>
      {payments.length === 0 && (
        <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
          No payments yet.
        </div>
      )}
      <div className="space-y-3">
        {payments.map((p) => (
          <div key={p.id} className="bg-white p-4 rounded-lg shadow flex items-center justify-between">
            <div>
              <p className="font-semibold">KES {parseFloat(p.amount).toLocaleString()}</p>
              <p className="text-sm text-gray-500">
                {p.paid_at ? new Date(p.paid_at).toLocaleString() : 'Pending'}{' '}
                {p.payment_no && `- Payment #: ${p.payment_no}`}
                {!p.payment_no && p.mpesa_receipt && `- Receipt: ${p.mpesa_receipt}`}
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                p.status === 'completed' ? 'bg-green-100 text-green-700' :
                p.status === 'failed' ? 'bg-red-100 text-red-700' :
                'bg-yellow-100 text-yellow-700'
              }`}>
                {p.status}
              </span>
              {p.status === 'completed' && (
                <a
                  href={`/api/payments/${p.id}/receipt`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  Receipt
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
