import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    api
      .get('/dashboard/tenant')
      .then(({ data }) => setData(data))
      .catch((err) => {
        const msg = err.response?.data?.error || err.message || 'Failed to load dashboard';
        setError(msg);
        console.error('Dashboard load error:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-8">Loading dashboard...</div>;
  if (error) return <div className="text-center py-8 text-red-600">{error}</div>;
  if (!data) return <div className="text-center py-8 text-red-600">Failed to load dashboard</div>;

  const isOverdue = data.totalOverdue > 0;
  const nearestDueDate = data.nearestDue ? new Date(data.nearestDue.due_date) : null;
  const daysUntilDue = nearestDueDate
    ? Math.ceil((nearestDueDate - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Welcome, {user?.name}</h1>
      <p className="text-gray-500 mb-6">House {data.house?.label}</p>

      {isOverdue && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          You have overdue invoices totaling KES {data.totalOverdue.toLocaleString()}. Please pay immediately.
        </div>
      )}

      {nearestDueDate && !isOverdue && daysUntilDue !== null && daysUntilDue <= 3 && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-4">
          Your next payment of KES {parseFloat(data.nearestDue.amount).toLocaleString()} is due in {daysUntilDue} day(s).
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Due</p>
          <p className="text-2xl font-bold text-blue-700">KES {data.totalDue.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Overdue</p>
          <p className={`text-2xl font-bold ${isOverdue ? 'text-red-600' : 'text-green-600'}`}>
            KES {data.totalOverdue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Monthly Rent</p>
          <p className="text-2xl font-bold text-gray-700">
            KES {data.house?.monthlyRent ? parseFloat(data.house.monthlyRent).toLocaleString() : '-'}
          </p>
        </div>
      </div>

      {data.pendingInvoices?.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Pending Invoices</h2>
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
                {data.pendingInvoices.map((inv) => (
                  <tr key={inv.id} className="border-t">
                    <td className="px-4 py-3">{inv.description || 'Rent'}</td>
                    <td className="px-4 py-3">KES {parseFloat(inv.amount).toLocaleString()}</td>
                    <td className="px-4 py-3">{new Date(inv.due_date).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <span className="text-yellow-600 text-xs font-medium">PENDING</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data.activeRequests?.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Active Maintenance Requests</h2>
          <div className="space-y-2">
            {data.activeRequests.slice(0, 3).map((r) => (
              <div key={r.id} className="bg-white p-3 rounded-lg shadow flex justify-between items-center">
                <div>
                  <p className="font-medium text-sm">{r.title}</p>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    r.status === 'in_progress' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>{r.status}</span>
                </div>
                <Link to="/maintenance" className="text-blue-700 text-sm hover:underline">View</Link>
              </div>
            ))}
            {data.activeRequests.length > 3 && <p className="text-sm text-gray-500">+{data.activeRequests.length - 3} more</p>}
          </div>
        </div>
      )}

      {data.activeLease && (
        <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            Active lease: <strong>{data.activeLease.house_label}</strong> | KES {parseFloat(data.activeLease.monthly_rent || 0).toLocaleString()}/mo
            {!data.activeLease.signed_by_tenant && <Link to="/lease" className="ml-2 underline">Sign now</Link>}
          </p>
        </div>
      )}

      <Link
        to="/pay"
        className="inline-block bg-blue-700 text-white px-6 py-3 rounded-lg hover:bg-blue-800 font-medium"
      >
        Pay Rent Now
      </Link>
    </div>
  );
}
