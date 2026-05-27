import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/documents')
      .then(({ data }) => setDocs(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-8">Loading...</div>;

  const formatSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Documents</h1>
      {docs.length === 0 && <p className="text-gray-500">No documents available.</p>}
      <div className="space-y-2">
        {docs.map((d) => (
          <div key={d.id} className="bg-white p-4 rounded-lg shadow flex justify-between items-center">
            <div>
              <h3 className="font-medium">{d.name}</h3>
              <p className="text-sm text-gray-500">{d.description || ''} {d.file_type} {formatSize(d.file_size)}</p>
              {d.documentable_type !== 'general' && <p className="text-xs text-gray-400">Category: {d.documentable_type}</p>}
            </div>
            <a href={`/api/documents/${d.id}/download`} className="bg-blue-700 text-white px-3 py-1 rounded text-sm hover:bg-blue-800">Download</a>
          </div>
        ))}
      </div>
    </div>
  );
}
