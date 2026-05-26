import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [form, setForm] = useState({ tenantId: '', title: '', message: '' });
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get('/announcements/all');
      setAnnouncements(data);
    } catch {
      toast.error('Failed to load announcements');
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

  const handleSend = async (e) => {
    e.preventDefault();
    try {
      await api.post('/announcements', {
        tenantId: form.tenantId || null,
        title: form.title,
        message: form.message,
      });
      toast.success('Announcement sent');
      setForm({ tenantId: '', title: '', message: '' });
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send announcement');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Announcements</h1>
        <button
          onClick={() => { setShowForm(!showForm); if (!showForm) loadTenants(); }}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'New Announcement'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSend} className="bg-white p-4 rounded-lg shadow mb-6 max-w-md">
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Send To</label>
            <select value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} className="w-full px-3 py-2 border rounded">
              <option value="">All Tenants</option>
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name} - {t.house_label}</option>
              ))}
            </select>
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Title</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Message</label>
            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required rows={4} className="w-full px-3 py-2 border rounded" />
          </div>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Send</button>
        </form>
      )}

      <div className="space-y-4">
        {announcements.map((a) => (
          <div key={a.id} className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-semibold">{a.title}</h3>
              <span className="text-xs text-gray-500">{new Date(a.sent_at).toLocaleString()}</span>
            </div>
            <p className="text-gray-700 mb-2">{a.message}</p>
            <p className="text-xs text-gray-500">
              Sent to: {a.tenant_name ? `${a.tenant_name} (${a.house_label || 'No house'})` : 'All Tenants'}
            </p>
          </div>
        ))}
        {announcements.length === 0 && <p className="text-gray-500">No announcements yet.</p>}
      </div>
    </div>
  );
}
