import { useState, useEffect } from 'react';
import api from '../services/api';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get('/announcements')
      .then(({ data }) => setAnnouncements(data))
      .catch((err) => {
        const msg = err.response?.data?.error || err.message || 'Failed to load announcements';
        setError(msg);
        console.error('Announcements load error:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-8">Loading...</div>;
  if (error) return <div className="text-center py-8 text-red-600">{error}</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Announcements</h1>
      {announcements.length === 0 && (
        <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
          No announcements yet.
        </div>
      )}
      <div className="space-y-4">
        {announcements.map((a) => (
          <div key={a.id} className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-semibold text-lg">{a.title}</h3>
              <span className="text-xs text-gray-500">{new Date(a.sent_at).toLocaleString()}</span>
            </div>
            <p className="text-gray-700 whitespace-pre-wrap">{a.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
