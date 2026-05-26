import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/invoices')
      .then(({ data }) => setInvoices(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Invoices</h1>
      {invoices.length === 0 && (
        <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
          No invoices issued yet.
        </div>
      )}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Description</th>
              <th className="text-left px-4 py-3">Amount</th>
              <th className="text-left px-4 py-3">Due Date</th>
              <th className="text-left px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => {
              const dueDate = new Date(inv.due_date);
              const isPastDue = dueDate < new Date() && inv.status === 'pending';
              return (
                <tr key={inv.id} className="border-t">
                  <td className="px-4 py-3">{inv.description || 'Rent'}</td>
                  <td className="px-4 py-3 font-medium">KES {parseFloat(inv.amount).toLocaleString()}</td>
                  <td className={`px-4 py-3 ${isPastDue ? 'text-red-600 font-medium' : ''}`}>
                    {dueDate.toLocaleDateString()}
                    {isPastDue && ' (Overdue)'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      inv.status === 'paid' ? 'bg-green-100 text-green-700' :
                      inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
