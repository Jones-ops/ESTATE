import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Maintenance() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', category: '' });
  const [selected, setSelected] = useState(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get('/maintenance');
      setRequests(data);
    } catch { toast.error('Failed to load requests'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/maintenance', form);
      toast.success('Maintenance request submitted');
      setForm({ title: '', description: '', priority: 'medium', category: '' });
      setShowForm(false);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleUploadImage = async (id, e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('image', file);
    try {
      await api.post(`/maintenance/${id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Image uploaded');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Upload failed'); }
    finally { setUploading(false); }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  const priorityColors = { low: 'bg-gray-100 text-gray-600', medium: 'bg-yellow-100 text-yellow-700', high: 'bg-orange-100 text-orange-700', urgent: 'bg-red-100 text-red-700' };
  const statusColors = { pending: 'bg-yellow-100 text-yellow-700', in_progress: 'bg-blue-100 text-blue-700', completed: 'bg-green-100 text-green-700', cancelled: 'bg-gray-100 text-gray-600' };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Maintenance</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800">
          {showForm ? 'Cancel' : 'New Request'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Title</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required className="w-full px-3 py-2 border rounded" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-sm font-medium mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 border rounded">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border rounded">
                <option value="">Select</option>
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical</option>
                <option value="structural">Structural</option>
                <option value="appliance">Appliance</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Submit Request</button>
        </form>
      )}

      <div className="space-y-3">
        {requests.map((r) => (
          <div key={r.id} className="bg-white p-4 rounded-lg shadow">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h3 className="font-semibold">{r.title}</h3>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[r.status]}`}>{r.status}</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${priorityColors[r.priority]}`}>{r.priority}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{r.description}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(r.created_at).toLocaleDateString()} {r.category ? `- ${r.category}` : ''}</p>
                {r.assigned_to_name && <p className="text-xs text-blue-600 mt-1">Assigned to: {r.assigned_to_name}</p>}
                {r.notes && (
                  <div className="mt-2 bg-gray-50 p-2 rounded">
                    <p className="text-xs font-medium text-gray-500">Updates:</p>
                    <pre className="text-xs whitespace-pre-wrap">{r.notes}</pre>
                  </div>
                )}
                {r.images?.length > 0 && (
                  <div className="flex space-x-2 mt-2">
                    {r.images.map((img) => (
                      <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer">
                        <img src={img.url} alt="" className="h-16 w-16 object-cover rounded border" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {r.status !== 'completed' && r.status !== 'cancelled' && (
              <div className="mt-2">
                <label className="text-xs text-blue-600 cursor-pointer hover:underline">
                  {uploading ? 'Uploading...' : 'Add Photo'}
                  <input type="file" accept="image/*" onChange={(e) => handleUploadImage(r.id, e)} className="hidden" disabled={uploading} />
                </label>
              </div>
            )}
          </div>
        ))}
        {requests.length === 0 && <p className="text-gray-500 text-center py-8">No maintenance requests yet.</p>}
      </div>
    </div>
  );
}
