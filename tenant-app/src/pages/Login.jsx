import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

export default function Login() {
  const [houses, setHouses] = useState([]);
  const [houseLabel, setHouseLabel] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/houses/all')
      .then(({ data }) => setHouses(data))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(houseLabel, pin);
      navigate('/');
    } catch (err) {
      if (err.response?.data?.code === 'REGISTRATION_INCOMPLETE') {
        toast.error('Please complete your registration first by setting a PIN.');
        navigate('/complete-registration');
        return;
      }
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md w-full max-w-sm">
        <h1 className="text-2xl font-bold mb-2 text-center">Tenant Login</h1>
        <p className="text-sm text-gray-500 mb-6 text-center">Enter your house number and PIN</p>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Select House</label>
          <select
            value={houseLabel}
            onChange={(e) => setHouseLabel(e.target.value)}
            required
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Choose your house...</option>
            {houses.map((h) => (
              <option key={h.id} value={h.label}>{h.label}</option>
            ))}
          </select>
        </div>
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">PIN</label>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            required
            maxLength={10}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-blue-700 text-white py-2 rounded hover:bg-blue-800 disabled:opacity-50"
        >
          {submitting ? 'Logging in...' : 'Login'}
        </button>
        <p className="text-sm text-center text-gray-500 mt-4">
          Don't have an account?{' '}
          <Link to="/register" className="text-blue-600 hover:underline">Register here</Link>
        </p>
      </form>
    </div>
  );
}
