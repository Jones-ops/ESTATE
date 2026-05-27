import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/dashboard/admin')
      .then(({ data }) => setStats(data))
      .catch((err) => {
        const msg = err.response?.data?.error || err.message || 'Failed to load dashboard';
        setError(msg);
        toast.error(msg);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-8">Loading dashboard...</div>;
  if (error) return <div className="text-center py-8 text-red-600">Error: {error}</div>;
  if (!stats) return <div className="text-center py-8 text-gray-500">No data</div>;

  const cards = [
    { label: 'Total Houses', value: stats.totalHouses, color: 'bg-blue-500' },
    { label: 'Occupied', value: stats.occupiedHouses, color: 'bg-green-500' },
    { label: 'Vacant', value: stats.vacantHouses, color: 'bg-yellow-500' },
    { label: 'Active Tenants', value: stats.activeTenants, color: 'bg-indigo-500' },
    { label: 'Collected (Month)', value: `KES ${stats.totalCollectedThisMonth.toLocaleString()}`, color: 'bg-emerald-500' },
    { label: 'Pending Invoices', value: stats.pendingInvoices, color: 'bg-orange-500' },
    { label: 'Overdue', value: stats.overdueInvoices, color: 'bg-red-500' },
    { label: 'Pending Maintenance', value: stats.pendingMaintenance, color: 'bg-purple-500' },
    { label: 'Pending Screenings', value: stats.pendingScreenings, color: 'bg-teal-500' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((card) => (
          <div key={card.label} className={`${card.color} text-white rounded-lg p-4`}>
            <p className="text-sm opacity-80">{card.label}</p>
            <p className="text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-semibold mb-4">Recent Payments</h2>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Tenant</th>
              <th className="text-left px-4 py-3">House</th>
              <th className="text-left px-4 py-3">Amount</th>
              <th className="text-left px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {stats.recentPayments?.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-3 text-gray-500">No recent payments</td></tr>
            )}
            {stats.recentPayments?.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="px-4 py-3">{p.tenant_name}</td>
                <td className="px-4 py-3">{p.house_label}</td>
                <td className="px-4 py-3">KES {parseFloat(p.amount).toLocaleString()}</td>
                <td className="px-4 py-3">{p.paid_at ? new Date(p.paid_at).toLocaleDateString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
