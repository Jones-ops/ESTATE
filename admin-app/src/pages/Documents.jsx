import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({ name: '', documentableType: 'general', documentableId: '', description: '' });
  const [file, setFile] = useState(null);

  const load = async () => {
    try {
      const params = filterType ? `?type=${filterType}` : '';
      const { data } = await api.get(`/documents${params}`);
      setDocs(data);
    } catch { toast.error('Failed to load documents'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filterType]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Select a file'); return; }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', uploadForm.name || file.name);
    formData.append('documentableType', uploadForm.documentableType);
    formData.append('documentableId', uploadForm.documentableId || '');
    formData.append('description', uploadForm.description);
    try {
      await api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Document uploaded');
      setShowUpload(false);
      setFile(null);
      setUploadForm({ name: '', documentableType: 'general', documentableId: '', description: '' });
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Upload failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this document?')) return;
    try {
      await api.delete(`/documents/${id}`);
      toast.success('Document deleted');
      load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Documents</h1>
        <button onClick={() => setShowUpload(!showUpload)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          {showUpload ? 'Cancel' : 'Upload Document'}
        </button>
      </div>

      {showUpload && (
        <form onSubmit={handleUpload} className="bg-white p-4 rounded-lg shadow mb-6 max-w-md">
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">File</label>
            <input type="file" onChange={(e) => setFile(e.target.files[0])} required className="w-full" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Document Name</label>
            <input value={uploadForm.name} onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })} className="w-full px-3 py-2 border rounded" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Category</label>
            <select value={uploadForm.documentableType} onChange={(e) => setUploadForm({ ...uploadForm, documentableType: e.target.value })} className="w-full px-3 py-2 border rounded">
              <option value="general">General</option>
              <option value="tenant">Tenant</option>
              <option value="house">House</option>
              <option value="lease">Lease</option>
            </select>
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Related ID (optional)</label>
            <input type="number" value={uploadForm.documentableId} onChange={(e) => setUploadForm({ ...uploadForm, documentableId: e.target.value })} className="w-full px-3 py-2 border rounded" placeholder="e.g. tenant/house/lease ID" />
          </div>
          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea value={uploadForm.description} onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })} className="w-full px-3 py-2 border rounded" />
          </div>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Upload</button>
        </form>
      )}

      <div className="mb-4">
        <label className="mr-2 text-sm font-medium">Filter:</label>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="border rounded px-3 py-1">
          <option value="">All</option>
          <option value="general">General</option>
          <option value="tenant">Tenant</option>
          <option value="house">House</option>
          <option value="lease">Lease</option>
        </select>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Size</th>
              <th className="text-left px-4 py-3">Uploaded By</th>
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id} className="border-t">
                <td className="px-4 py-3">{d.name}</td>
                <td className="px-4 py-3"><span className="bg-gray-100 px-2 py-1 rounded text-xs">{d.documentable_type}</span></td>
                <td className="px-4 py-3">{d.file_type}</td>
                <td className="px-4 py-3">{formatSize(d.file_size)}</td>
                <td className="px-4 py-3">{d.uploaded_by_name || '-'}</td>
                <td className="px-4 py-3">{new Date(d.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">View</a>
                  <a href={`/api/documents/${d.id}/download`} className="text-green-600 hover:underline">Download</a>
                  <button onClick={() => handleDelete(d.id)} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {docs.length === 0 && <p className="p-4 text-gray-500">No documents found.</p>}
      </div>
    </div>
  );
}
