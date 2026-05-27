import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function Lease() {
  const [lease, setLease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    api.get('/leases')
      .then(({ data }) => {
        const active = data.find((l) => l.is_active && l.tenant_id === user?.id);
        setLease(active || data[0] || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleSign = async () => {
    if (!lease) return;
    setSigning(true);
    try {
      await api.post(`/leases/${lease.id}/sign`);
      toast.success('Lease signed');
      const { data } = await api.get(`/leases/${lease.id}`);
      setLease(data);
    } catch (err) { toast.error(err.response?.data?.error || 'Signing failed'); }
    finally { setSigning(false); }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  if (!lease) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">My Lease</h1>
        <p className="text-gray-500">No lease agreement found.</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Lease Agreement</h1>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Property</p>
            <p className="font-medium">{lease.house_label}</p>
          </div>
          <div>
            <p className="text-gray-500">Monthly Rent</p>
            <p className="font-medium">KES {parseFloat(lease.monthly_rent || 0).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-500">Start Date</p>
            <p className="font-medium">{new Date(lease.start_date).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-gray-500">End Date</p>
            <p className="font-medium">{lease.end_date ? new Date(lease.end_date).toLocaleDateString() : 'Ongoing'}</p>
          </div>
          <div>
            <p className="text-gray-500">Status</p>
            <p className={`font-medium ${lease.is_active ? 'text-green-600' : 'text-gray-600'}`}>{lease.is_active ? 'Active' : 'Ended'}</p>
          </div>
          <div>
            <p className="text-gray-500">Deposit</p>
            <p className="font-medium">{lease.deposit_amount ? `KES ${parseFloat(lease.deposit_amount).toLocaleString()} ${lease.deposit_paid ? '(Paid)' : '(Unpaid)'}` : 'N/A'}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-gray-500 text-sm mb-2">Terms & Conditions</p>
          <div className="bg-gray-50 p-4 rounded text-sm whitespace-pre-wrap">{lease.terms || 'Standard terms apply.'}</div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <div>
            <p className="text-sm">
              Your Signature: {lease.signed_by_tenant ? <span className="text-green-600 font-medium">Signed</span> : <span className="text-yellow-600 font-medium">Pending</span>}
            </p>
            <p className="text-sm">
              Landlord Signature: {lease.signed_by_landlord ? <span className="text-green-600 font-medium">Signed</span> : <span className="text-yellow-600 font-medium">Pending</span>}
            </p>
            {lease.signed_at && <p className="text-xs text-gray-400 mt-1">Signed on: {new Date(lease.signed_at).toLocaleDateString()}</p>}
          </div>
          <div className="space-x-2">
            {!lease.signed_by_tenant && lease.is_active && (
              <button onClick={handleSign} disabled={signing} className="bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800 disabled:opacity-50">
                {signing ? 'Signing...' : 'Sign Lease'}
              </button>
            )}
            <a href={`/api/leases/${lease.id}/pdf`} target="_blank" rel="noopener noreferrer" className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 inline-block text-center">
              Download PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
