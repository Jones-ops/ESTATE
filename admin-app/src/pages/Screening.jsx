import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Screening() {
  const [screenings, setScreenings] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editForm, setEditForm] = useState({});

  const load = async () => {
    try {
      const params = filter ? `?status=${filter}` : '';
      const { data } = await api.get(`/screening${params}`);
      setScreenings(data);
    } catch { toast.error('Failed to load screenings'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const loadTenants = async () => {
    try {
      const { data } = await api.get('/tenants?active=true');
      setTenants(data);
    } catch {}
  };

  const initiateScreening = async (tenantId) => {
    try {
      await api.post('/screening', { tenantId });
      toast.success('Screening initiated');
      setShowCreate(false);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const handleAction = async (id, action) => {
    try {
      await api.post(`/screening/${id}/${action}`);
      toast.success(`Screening ${action === 'approve' ? 'approved' : 'rejected'}`);
      setSelected(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const calcRisk = async (id) => {
    try {
      const { data } = await api.post(`/screening/${id}/calculate-risk`);
      toast.success(`Risk score: ${data.risk_score} (${data.risk_level})`);
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const verifyId = async (id) => {
    try {
      await api.post(`/screening/${id}/verify-id`);
      toast.success('ID verified');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const updateScreening = async () => {
    if (!selected) return;
    try {
      await api.put(`/screening/${selected.id}`, editForm);
      toast.success('Updated');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  if (loading) return <div>Loading...</div>;

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    in_progress: 'bg-blue-100 text-blue-700',
    cleared: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-700',
  };

  const riskColors = {
    low: 'bg-green-100 text-green-700',
    medium: 'bg-yellow-100 text-yellow-700',
    high: 'bg-red-100 text-red-700',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Tenant Screening</h1>
        <button onClick={() => { setShowCreate(!showCreate); if (!showCreate) loadTenants(); }} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          {showCreate ? 'Cancel' : 'New Screening'}
        </button>
      </div>

      {showCreate && (
        <div className="bg-white p-4 rounded-lg shadow mb-6 max-w-md">
          <h3 className="font-semibold mb-3">Select Tenant to Screen</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {tenants.filter((t) => t.is_active).map((t) => (
              <div key={t.id} className="flex justify-between items-center p-2 border rounded hover:bg-gray-50">
                <span>{t.name} - {t.house_label}</span>
                <button onClick={() => initiateScreening(t.id)} className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600">Screen</button>
              </div>
            ))}
            {tenants.length === 0 && <p className="text-gray-500">No active tenants</p>}
          </div>
        </div>
      )}

      <div className="mb-4">
        <label className="mr-2 text-sm font-medium">Filter:</label>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border rounded px-3 py-1">
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="cleared">Cleared</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Tenant</th>
              <th className="text-left px-4 py-3">House</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Risk Level</th>
              <th className="text-left px-4 py-3">Score</th>
              <th className="text-left px-4 py-3">ID Verified</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {screenings.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="px-4 py-3">{s.tenant_name}</td>
                <td className="px-4 py-3">{s.house_label || '-'}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[s.screening_status]}`}>{s.screening_status}</span>
                </td>
                <td className="px-4 py-3">
                  {s.risk_level ? <span className={`px-2 py-1 rounded text-xs font-medium ${riskColors[s.risk_level]}`}>{s.risk_level}</span> : '-'}
                </td>
                <td className="px-4 py-3">{s.risk_score ?? '-'}</td>
                <td className="px-4 py-3">{s.id_verified ? 'Yes' : 'No'}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button onClick={() => { setSelected(s); setEditForm(s); }} className="text-blue-600 hover:underline">View</button>
                  <button onClick={() => calcRisk(s.id)} className="text-green-600 hover:underline">Calc Risk</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {screenings.length === 0 && <p className="p-4 text-gray-500">No screenings found.</p>}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-lg w-full max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">Screening: {selected.tenant_name}</h3>

            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-sm text-gray-600 mb-1">Identity</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>ID Number: {editForm.id_number || '-'}</div>
                  <div>ID Type: {editForm.id_type || '-'}</div>
                  <div>Verified: {selected.id_verified ? 'Yes' : 'No'}</div>
                </div>
                <div className="mt-2 space-x-2">
                  <input placeholder="ID Number" value={editForm.id_number || ''} onChange={(e) => setEditForm({ ...editForm, id_number: e.target.value })} className="border rounded px-2 py-1 text-sm w-32" />
                  <select value={editForm.id_type || ''} onChange={(e) => setEditForm({ ...editForm, id_type: e.target.value })} className="border rounded px-2 py-1 text-sm">
                    <option value="">Type</option>
                    <option value="national_id">National ID</option>
                    <option value="passport">Passport</option>
                    <option value="driving_license">Driving License</option>
                  </select>
                  {!selected.id_verified && <button onClick={() => verifyId(selected.id)} className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">Verify ID</button>}
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-gray-600 mb-1">References</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <input placeholder="Referee Name" value={editForm.referee_name || ''} onChange={(e) => setEditForm({ ...editForm, referee_name: e.target.value })} className="border rounded px-2 py-1" />
                  <input placeholder="Referee Phone" value={editForm.referee_phone || ''} onChange={(e) => setEditForm({ ...editForm, referee_phone: e.target.value })} className="border rounded px-2 py-1" />
                  <input placeholder="Relationship" value={editForm.referee_relationship || ''} onChange={(e) => setEditForm({ ...editForm, referee_relationship: e.target.value })} className="border rounded px-2 py-1" />
                </div>
                {selected.referee_feedback && <div className="mt-1 text-sm text-gray-600">Feedback: {selected.referee_feedback}</div>}
              </div>

              <div>
                <h4 className="font-semibold text-sm text-gray-600 mb-1">Employment</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <input placeholder="Employer" value={editForm.employer_name || ''} onChange={(e) => setEditForm({ ...editForm, employer_name: e.target.value })} className="border rounded px-2 py-1" />
                  <input placeholder="Employer Phone" value={editForm.employer_phone || ''} onChange={(e) => setEditForm({ ...editForm, employer_phone: e.target.value })} className="border rounded px-2 py-1" />
                  <select value={editForm.employment_status || ''} onChange={(e) => setEditForm({ ...editForm, employment_status: e.target.value })} className="border rounded px-2 py-1">
                    <option value="">Status</option>
                    <option value="employed">Employed</option>
                    <option value="self-employed">Self-Employed</option>
                    <option value="unemployed">Unemployed</option>
                  </select>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-gray-600 mb-1">Notes</h4>
                <textarea value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" rows={3} />
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <div className="space-x-2">
                {selected.screening_status === 'pending' && (
                  <>
                    <button onClick={() => handleAction(selected.id, 'approve')} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Approve</button>
                    <button onClick={() => handleAction(selected.id, 'reject')} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">Reject</button>
                  </>
                )}
                <button onClick={updateScreening} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Save Changes</button>
              </div>
              <button onClick={() => setSelected(null)} className="bg-gray-300 px-4 py-2 rounded">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
