import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import CompleteRegistration from './pages/CompleteRegistration';
import Dashboard from './pages/Dashboard';
import Pay from './pages/Pay';
import PaymentHistory from './pages/PaymentHistory';
import Invoices from './pages/Invoices';
import Announcements from './pages/Announcements';
import Profile from './pages/Profile';
import Maintenance from './pages/Maintenance';
import Documents from './pages/Documents';
import Lease from './pages/Lease';
import Layout from './components/Layout';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route path="/complete-registration" element={user ? <Navigate to="/" replace /> : <CompleteRegistration />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="pay" element={<Pay />} />
        <Route path="payments" element={<PaymentHistory />} />
        <Route path="invoices" element={<Invoices />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="maintenance" element={<Maintenance />} />
        <Route path="documents" element={<Documents />} />
        <Route path="lease" element={<Lease />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
