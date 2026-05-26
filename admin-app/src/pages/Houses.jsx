import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Houses() {
  const [houses, setHouses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ label: '', description: '', monthlyRent: '', rentDueDay: '5' });
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get('/houses');
      setHouses(data);
    } catch {
      toast.error('Failed to load houses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      monthlyRent: parseFloat(form.monthlyRent) || 0,
      rentDueDay: parseInt(form.rentDueDay, 10) || 5,
    };
    try {
      if (editId) {
        await api.put(`/houses/${editId}`, payload);
        toast.success('House updated');
      } else {
        await api.post('/houses', payload);
        toast.success('House created');
      }
      setForm({ label: '', description: '', monthlyRent: '', rentDueDay: '5' });
      setShowForm(false);
      setEditId(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save house');
    }
  };

  const handleEdit = (house) => {
    setForm({
      label: house.label,
      description: house.description || '',
      monthlyRent: house.monthly_rent,
      rentDueDay: String(house.rent_due_day ?? 5),
    });
    setEditId(house.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this house?')) return;
    try {
      await api.delete(`/houses/${id}`);
      toast.success('House deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Houses</h1>
        <button
          onClick={() => { setShowForm(!showForm); setEditId(null); setForm({ label: '', description: '', monthlyRent: '', rentDueDay: '5' }); }}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'Add House'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow mb-6 max-w-md">
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">House Label</label>
            <input
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              required
              className="w-full px-3 py-2 border rounded"
              placeholder="e.g. Block A-1"
            />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Monthly Rent (KES)</label>
            <input
              type="number"
              value={form.monthlyRent}
              onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Rent Due Day of Month</label>
            <input
              type="number"
              min={1}
              max={31}
              value={form.rentDueDay}
              onChange={(e) => setForm({ ...form, rentDueDay: e.target.value })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
            {editId ? 'Update' : 'Create'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Label</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Rent</th>
              <th className="text-left px-4 py-3">Due Day</th>
              <th className="text-left px-4 py-3">Current Tenant</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {houses.map((h) => (
              <tr key={h.id} className="border-t">
                <td className="px-4 py-3 font-medium">{h.label}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    h.status === 'occupied' ? 'bg-green-100 text-green-700' :
                    h.status === 'assigned' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {h.status}
                  </span>
                </td>
                <td className="px-4 py-3">KES {parseFloat(h.monthly_rent || 0).toLocaleString()}</td>
                <td className="px-4 py-3">Day {h.rent_due_day ?? 5}</td>
                <td className="px-4 py-3">{h.current_tenant?.name || '-'}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button onClick={() => handleEdit(h)} className="text-blue-600 hover:underline">Edit</button>
                  <button onClick={() => handleDelete(h.id)} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {houses.length === 0 && <p className="p-4 text-gray-500">No houses yet.</p>}
      </div>
    </div>
  );
}
