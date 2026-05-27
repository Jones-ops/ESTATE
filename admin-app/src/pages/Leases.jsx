import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Leases() {
  const [leases, setLeases] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [houses, setHouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ tenantId: '', houseId: '', startDate: '', endDate: '', monthlyRent: '', depositAmount: '', depositPaid: false, terms: '' });

  const load = async () => {
    try {
      const { data } = await api.get('/leases');
      setLeases(data);
    } catch { toast.error('Failed to load leases'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const loadOptions = async () => {
    try {
      const [tRes, hRes] = await Promise.all([api.get('/tenants?active=true'), api.get('/houses')]);
      setTenants(tRes.data);
      setHouses(hRes.data);
    } catch {}
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leases', { ...form, monthlyRent: parseFloat(form.monthlyRent) || 0, depositAmount: parseFloat(form.depositAmount) || null });
      toast.success('Lease created');
      setForm({ tenantId: '', houseId: '', startDate: '', endDate: '', monthlyRent: '', depositAmount: '', depositPaid: false, terms: '' });
      setShowForm(false);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleTerminate = async (id) => {
    if (!confirm('Terminate this lease?')) return;
    try {
      await api.post(`/leases/${id}/terminate`);
      toast.success('Lease terminated');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Leases</h1>
        <button onClick={() => { setShowForm(!showForm); if (!showForm) loadOptions(); }} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          {showForm ? 'Cancel' : 'New Lease'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white p-4 rounded-lg shadow mb-6 max-w-lg">
          <div className="grid grid-cols-2 gap-3">
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Tenant</label>
              <select value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} required className="w-full px-3 py-2 border rounded">
                <option value="">Select tenant</option>
                {tenants.filter((t) => t.is_active).map((t) => <option key={t.id} value={t.id}>{t.name} - {t.house_label}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">House</label>
              <select value={form.houseId} onChange={(e) => setForm({ ...form, houseId: e.target.value })} className="w-full px-3 py-2 border rounded">
                <option value="">Auto (from tenant)</option>
                {houses.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required className="w-full px-3 py-2 border rounded" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">End Date (optional)</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="w-full px-3 py-2 border rounded" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Monthly Rent (KES)</label>
              <input type="number" value={form.monthlyRent} onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })} className="w-full px-3 py-2 border rounded" />
            </div>
            <div className="mb-3">
              <label className="block text-sm font-medium mb-1">Deposit (KES)</label>
              <input type="number" value={form.depositAmount} onChange={(e) => setForm({ ...form, depositAmount: e.target.value })} className="w-full px-3 py-2 border rounded" />
            </div>
          </div>
          <div className="mb-3 flex items-center">
            <input type="checkbox" checked={form.depositPaid} onChange={(e) => setForm({ ...form, depositPaid: e.target.checked })} className="mr-2" />
            <label className="text-sm">Deposit Paid</label>
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Terms</label>
            <textarea value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} className="w-full px-3 py-2 border rounded" rows={3} />
          </div>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Create Lease</button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Tenant</th>
              <th className="text-left px-4 py-3">House</th>
              <th className="text-left px-4 py-3">Start</th>
              <th className="text-left px-4 py-3">End</th>
              <th className="text-left px-4 py-3">Rent</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Signed</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leases.map((l) => (
              <tr key={l.id} className="border-t">
                <td className="px-4 py-3">{l.tenant_name}</td>
                <td className="px-4 py-3">{l.house_label}</td>
                <td className="px-4 py-3">{new Date(l.start_date).toLocaleDateString()}</td>
                <td className="px-4 py-3">{l.end_date ? new Date(l.end_date).toLocaleDateString() : 'Ongoing'}</td>
                <td className="px-4 py-3">KES {parseFloat(l.monthly_rent || 0).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${l.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{l.is_active ? 'Active' : 'Ended'}</span>
                </td>
                <td className="px-4 py-3">{l.signed_by_tenant && l.signed_by_landlord ? 'Yes' : 'Pending'}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <a href={`/api/leases/${l.id}/pdf`} target="_blank" className="text-blue-600 hover:underline text-sm">PDF</a>
                  {l.is_active && <button onClick={() => handleTerminate(l.id)} className="text-red-600 hover:underline text-sm">Terminate</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leases.length === 0 && <p className="p-4 text-gray-500">No leases found.</p>}
      </div>
    </div>
  );
}
