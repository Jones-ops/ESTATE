import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/payments')
      .then(({ data }) => setPayments(data))
      .catch((err) => toast.error(err.response?.data?.error || 'Failed to load payments'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Payments</h1>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Payment #</th>
              <th className="text-left px-4 py-3">Tenant</th>
              <th className="text-left px-4 py-3">House</th>
              <th className="text-left px-4 py-3">Phone</th>
              <th className="text-left px-4 py-3">Amount</th>
              <th className="text-left px-4 py-3">M-Pesa Receipt</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-left px-4 py-3">Receipt</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="px-4 py-3 font-medium">{p.payment_no || p.mpesa_receipt || p.id}</td>
                <td className="px-4 py-3">{p.tenant_name}</td>
                <td className="px-4 py-3">{p.house_label}</td>
                <td className="px-4 py-3">{p.tenant_phone}</td>
                <td className="px-4 py-3">KES {parseFloat(p.amount).toLocaleString()}</td>
                <td className="px-4 py-3">{p.mpesa_receipt || '-'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    p.status === 'completed' ? 'bg-green-100 text-green-700' :
                    p.status === 'failed' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3">{p.paid_at ? new Date(p.paid_at).toLocaleString() : '-'}</td>
                <td className="px-4 py-3">
                  {p.status === 'completed' && (
                    <a
                      href={`/api/payments/${p.id}/receipt`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Download
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 && <p className="p-4 text-gray-500">No payments yet.</p>}
      </div>
    </div>
  );
}
