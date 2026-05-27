import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Maintenance() {
  const [requests, setRequests] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [selected, setSelected] = useState(null);
  const [noteInput, setNoteInput] = useState('');

  const load = async () => {
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (filterPriority) params.set('priority', filterPriority);
      const { data } = await api.get(`/maintenance?${params}`);
      setRequests(data);
    } catch { toast.error('Failed to load maintenance requests'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filterStatus, filterPriority]);

  const loadAdmins = async () => {
    try {
      const { data } = await api.get('/dashboard/admin');
      setAdmins([]);
    } catch {}
    try {
      const resp = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` } });
      if (resp.ok) {
        const me = await resp.json();
        setAdmins([{ id: me.id, name: me.name }]);
      }
    } catch {}
  };

  const handleAssign = async (id, adminId) => {
    try {
      await api.post(`/maintenance/${id}/assign`, { adminId: adminId || null });
      toast.success('Assigned');
      setSelected(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleStatus = async (id, status) => {
    try {
      await api.post(`/maintenance/${id}/status`, { status });
      toast.success(`Status set to ${status}`);
      setSelected(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleAddNote = async (id) => {
    if (!noteInput.trim()) return;
    try {
      await api.post(`/maintenance/${id}/notes`, { notes: noteInput });
      toast.success('Note added');
      setNoteInput('');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleUploadImage = async (id, e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    formData.append('caption', '');
    try {
      await api.post(`/maintenance/${id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Image uploaded');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  if (loading) return <div>Loading...</div>;

  const priorityColors = { low: 'bg-gray-100 text-gray-600', medium: 'bg-yellow-100 text-yellow-700', high: 'bg-orange-100 text-orange-700', urgent: 'bg-red-100 text-red-700' };
  const statusColors = { pending: 'bg-yellow-100 text-yellow-700', in_progress: 'bg-blue-100 text-blue-700', completed: 'bg-green-100 text-green-700', cancelled: 'bg-gray-100 text-gray-600' };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Maintenance Requests</h1>
      </div>

      <div className="mb-4 flex space-x-4">
        <div>
          <label className="mr-2 text-sm font-medium">Status:</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="border rounded px-3 py-1">
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label className="mr-2 text-sm font-medium">Priority:</label>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="border rounded px-3 py-1">
            <option value="">All</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Title</th>
              <th className="text-left px-4 py-3">Tenant</th>
              <th className="text-left px-4 py-3">House</th>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-left px-4 py-3">Priority</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Assigned</th>
              <th className="text-left px-4 py-3">Created</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-4 py-3 font-medium">{r.title}</td>
                <td className="px-4 py-3">{r.tenant_name}</td>
                <td className="px-4 py-3">{r.house_label}</td>
                <td className="px-4 py-3">{r.category || '-'}</td>
                <td className="px-4 py-3"><span className={`px-2 py-1 rounded text-xs font-medium ${priorityColors[r.priority]}`}>{r.priority}</span></td>
                <td className="px-4 py-3"><span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[r.status]}`}>{r.status}</span></td>
                <td className="px-4 py-3">{r.assigned_to_name || '-'}</td>
                <td className="px-4 py-3">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setSelected(r); loadAdmins(); }} className="text-blue-600 hover:underline">Manage</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {requests.length === 0 && <p className="p-4 text-gray-500">No maintenance requests.</p>}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-lg w-full max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-2">{selected.title}</h3>
            <p className="text-sm text-gray-500 mb-4">by {selected.tenant_name} — House {selected.house_label}</p>

            <div className="text-sm space-y-2 mb-4">
              <p><strong>Description:</strong> {selected.description}</p>
              <p><strong>Category:</strong> {selected.category || '-'}</p>
              <p><strong>Priority:</strong> <span className={`px-2 py-1 rounded text-xs font-medium ${priorityColors[selected.priority]}`}>{selected.priority}</span></p>
              <p><strong>Status:</strong> <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[selected.status]}`}>{selected.status}</span></p>
              <p><strong>Assigned to:</strong> {selected.assigned_to_name || 'Unassigned'}</p>
              {selected.completed_at && <p><strong>Completed:</strong> {new Date(selected.completed_at).toLocaleDateString()}</p>}
              {selected.cost && <p><strong>Cost:</strong> KES {parseFloat(selected.cost).toLocaleString()}</p>}
            </div>

            {selected.images?.length > 0 && (
              <div className="mb-4">
                <h4 className="font-semibold text-sm mb-2">Images</h4>
                <div className="flex space-x-2 overflow-x-auto">
                  {selected.images.map((img) => (
                    <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer">
                      <img src={img.url} alt={img.caption || ''} className="h-20 w-20 object-cover rounded border" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {selected.notes && (
              <div className="mb-4">
                <h4 className="font-semibold text-sm mb-1">Notes</h4>
                <pre className="text-xs bg-gray-50 p-2 rounded whitespace-pre-wrap">{selected.notes}</pre>
              </div>
            )}

            <div className="border-t pt-4 space-y-3">
              <div className="flex space-x-2">
                <select onChange={(e) => handleAssign(selected.id, parseInt(e.target.value) || null)} defaultValue="" className="border rounded px-2 py-1 text-sm flex-1">
                  <option value="" disabled>Assign to...</option>
                  {admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="flex space-x-2">
                {selected.status !== 'completed' && <button onClick={() => handleStatus(selected.id, 'completed')} className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">Complete</button>}
                {selected.status === 'pending' && <button onClick={() => handleStatus(selected.id, 'in_progress')} className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">Start</button>}
                {selected.status !== 'cancelled' && <button onClick={() => handleStatus(selected.id, 'cancelled')} className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700">Cancel</button>}
              </div>
              <div className="flex space-x-2">
                <input value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Add a note..." className="border rounded px-2 py-1 text-sm flex-1" />
                <button onClick={() => handleAddNote(selected.id)} className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700">Add Note</button>
              </div>
              <div>
                <label className="text-sm text-gray-600 cursor-pointer hover:text-blue-600">
                  Upload Image
                  <input type="file" accept="image/*" onChange={(e) => handleUploadImage(selected.id, e)} className="hidden" />
                </label>
              </div>
            </div>

            <div className="mt-4 text-right">
              <button onClick={() => setSelected(null)} className="bg-gray-300 px-4 py-2 rounded">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
