import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Tenants() {
  const [tenants, setTenants] = useState([]);
  const [availableHouses, setAvailableHouses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('true');
  const [form, setForm] = useState({ name: '', phone: '', email: '', houseId: '' });
  const [loading, setLoading] = useState(true);
  const [resetPinForm, setResetPinForm] = useState({ id: '', show: false, newPin: '' });

  const load = async () => {
    try {
      const { data } = await api.get(`/tenants?active=${filter}`);
      setTenants(data);
    } catch {
      toast.error('Failed to load tenants');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableHouses = async () => {
    try {
      const { data } = await api.get('/houses/available');
      setAvailableHouses(data);
    } catch {}
  };

  useEffect(() => { load(); }, [filter]);

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tenants/register', form);
      toast.success('Tenant pre-registered. They must set a PIN to activate.');
      setForm({ name: '', phone: '', email: '', houseId: '' });
      setShowForm(false);
      load();
    } catch (err) {
      const details = err.response?.data?.details;
      const msg = details
        ? details.map((d) => `${d.field}: ${d.message}`).join(', ')
        : err.response?.data?.error || 'Registration failed';
      toast.error(msg);
    }
  };

  const handleMoveOut = async (id) => {
    if (!confirm('Move this tenant out? This will free the house and revoke their access.')) return;
    try {
      await api.post(`/tenants/${id}/move-out`);
      toast.success('Tenant moved out');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Move-out failed');
    }
  };

  const handleCancelPreRegistration = async (id) => {
    if (!confirm('Cancel this pre-registration? The house will become vacant again.')) return;
    try {
      await api.post(`/tenants/${id}/cancel-preregistration`);
      toast.success('Pre-registration cancelled');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cancel failed');
    }
  };

  const handleResetPin = async (id) => {
    try {
      await api.post(`/tenants/${id}/reset-pin`, { newPin: resetPinForm.newPin });
      toast.success('PIN reset. Tenant must log in again.');
      setResetPinForm({ id: '', show: false, newPin: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'PIN reset failed');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Tenants</h1>
        <button
          onClick={() => { setShowForm(!showForm); if (!showForm) loadAvailableHouses(); }}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Pre-Register Tenant'}
        </button>
      </div>

      <div className="mb-4">
        <label className="mr-2 text-sm font-medium">Filter:</label>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border rounded px-3 py-1">
          <option value="true">Active & Pending</option>
          <option value="false">Moved Out</option>
          <option value="">All</option>
        </select>
      </div>

      {showForm && (
        <form onSubmit={handleRegister} className="bg-white p-4 rounded-lg shadow mb-6 max-w-md">
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Tenant Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Phone (e.g. 0712345678)</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Email (optional)</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Assign House</label>
            <select value={form.houseId} onChange={(e) => setForm({ ...form, houseId: e.target.value })} required className="w-full px-3 py-2 border rounded">
              <option value="">Select a vacant house</option>
              {availableHouses.map((h) => (
                <option key={h.id} value={h.id}>{h.label} (KES {parseFloat(h.monthly_rent).toLocaleString()})</option>
              ))}
            </select>
          </div>
          <p className="text-xs text-gray-500 mb-3">The tenant will set their own PIN when they complete registration on the tenant portal.</p>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Pre-Register</button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Phone</th>
              <th className="text-left px-4 py-3">House</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Moved In</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tenants.map((t) => {
              const statusText = !t.is_active && !t.pin_set ? 'Pending' : t.is_active ? 'Active' : 'Moved Out';
              const statusColor = !t.is_active && !t.pin_set ? 'bg-yellow-100 text-yellow-700' : t.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700';
              return (
                <tr key={t.id} className="border-t">
                  <td className="px-4 py-3">{t.name}</td>
                  <td className="px-4 py-3">{t.phone}</td>
                  <td className="px-4 py-3">{t.house_label || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${statusColor}`}>{statusText}</span>
                  </td>
                  <td className="px-4 py-3">{t.moved_in_at ? new Date(t.moved_in_at).toLocaleDateString() : '-'}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {!t.pin_set && !t.is_active && (
                      <button onClick={() => handleCancelPreRegistration(t.id)} className="text-red-600 hover:underline">Cancel</button>
                    )}
                    {t.is_active && (
                      <>
                        <button onClick={() => handleMoveOut(t.id)} className="text-red-600 hover:underline">Move Out</button>
                        <button
                          onClick={() => setResetPinForm({ id: t.id, show: true, newPin: '' })}
                          className="text-yellow-600 hover:underline"
                        >
                          Reset PIN
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tenants.length === 0 && <p className="p-4 text-gray-500">No tenants found.</p>}
      </div>

      {resetPinForm.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <h3 className="text-lg font-bold mb-4">Reset Tenant PIN</h3>
            <input
              type="password"
              value={resetPinForm.newPin}
              onChange={(e) => setResetPinForm({ ...resetPinForm, newPin: e.target.value })}
              placeholder="New PIN (4-10 digits)"
              maxLength={10}
              className="w-full px-3 py-2 border rounded mb-4"
            />
            <div className="flex space-x-2">
              <button onClick={() => handleResetPin(resetPinForm.id)} className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700">Reset</button>
              <button onClick={() => setResetPinForm({ id: '', show: false, newPin: '' })} className="bg-gray-300 px-4 py-2 rounded">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
