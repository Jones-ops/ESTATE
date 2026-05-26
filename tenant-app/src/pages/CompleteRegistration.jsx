import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export default function CompleteRegistration() {
  const [houses, setHouses] = useState([]);
  const [form, setForm] = useState({ houseId: '', phone: '', pin: '' });
  const [submitting, setSubmitting] = useState(false);
  const { completeRegistration } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/houses/assigned')
      .then(({ data }) => setHouses(data))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await completeRegistration(form);
      toast.success('Registration complete! Welcome.');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Completion failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold mb-2 text-center">Complete Registration</h1>
        <p className="text-sm text-gray-500 mb-6 text-center">
          Your admin has pre-registered you. Select your house, verify your phone, and set your PIN.
        </p>

        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Your Pre-Registered House</label>
          <select
            value={form.houseId}
            onChange={(e) => setForm({ ...form, houseId: e.target.value })}
            required
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Choose your house...</option>
            {houses.map((h) => (
              <option key={h.id} value={h.id}>{h.label}</option>
            ))}
          </select>
        </div>

        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-700 mb-1">Verify Your Phone Number</label>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter the phone number admin registered"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Create Your PIN (4-10 digits)</label>
          <input
            type="password"
            value={form.pin}
            onChange={(e) => setForm({ ...form, pin: e.target.value })}
            required
            maxLength={10}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter a numeric PIN"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-blue-700 text-white py-2 rounded hover:bg-blue-800 disabled:opacity-50 mb-4"
        >
          {submitting ? 'Setting up...' : 'Activate Account'}
        </button>

        <p className="text-sm text-center text-gray-500">
          Already set up?{' '}
          <Link to="/login" className="text-blue-600 hover:underline">Login</Link>
        </p>
      </form>
    </div>
  );
}
