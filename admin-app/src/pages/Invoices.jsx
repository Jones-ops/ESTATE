import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ tenantId: '', amount: '', dueDate: '', description: '' });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get('/invoices');
      setInvoices(data);
    } catch {
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const loadTenants = async () => {
    try {
      const { data } = await api.get('/tenants?active=true');
      setTenants(data);
    } catch {}
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/invoices', form);
      toast.success('Invoice created');
      setForm({ tenantId: '', amount: '', dueDate: '', description: '' });
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create invoice');
    }
  };

  const handleGenerateMonthly = async () => {
    if (!confirm('Generate rent invoices for all active tenants this month?')) return;
    try {
      const { data } = await api.post('/invoices/generate-monthly');
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate invoices');
    }
  };

  const handleMarkPaid = async (id) => {
    try {
      await api.put(`/invoices/${id}`, { status: 'paid' });
      toast.success('Invoice marked as paid');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Invoices</h1>
        <div className="flex space-x-2">
          <button
            onClick={handleGenerateMonthly}
            className="bg-emerald-600 text-white px-4 py-2 rounded hover:bg-emerald-700"
          >
            Generate Monthly
          </button>
          <button
            onClick={() => { setShowForm(!showForm); if (!showForm) loadTenants(); }}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            {showForm ? 'Cancel' : 'Create Invoice'}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white p-4 rounded-lg shadow mb-6 max-w-md">
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Tenant</label>
            <select value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} required className="w-full px-3 py-2 border rounded">
              <option value="">Select tenant</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name} - {t.house_label}</option>
              ))}
            </select>
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Amount (KES)</label>
            <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Due Date</label>
            <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded" />
          </div>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Create</button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Tenant</th>
              <th className="text-left px-4 py-3">House</th>
              <th className="text-left px-4 py-3">Amount</th>
              <th className="text-left px-4 py-3">Due Date</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-t">
                <td className="px-4 py-3">{inv.tenant_name}</td>
                <td className="px-4 py-3">{inv.house_label}</td>
                <td className="px-4 py-3">KES {parseFloat(inv.amount).toLocaleString()}</td>
                <td className="px-4 py-3">{new Date(inv.due_date).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    inv.status === 'paid' ? 'bg-green-100 text-green-700' :
                    inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {inv.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {inv.status === 'pending' && (
                    <button onClick={() => handleMarkPaid(inv.id)} className="text-green-600 hover:underline">Mark Paid</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {invoices.length === 0 && <p className="p-4 text-gray-500">No invoices yet.</p>}
      </div>
    </div>
  );
}
