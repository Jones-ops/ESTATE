import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Houses from './pages/Houses';
import Tenants from './pages/Tenants';
import Invoices from './pages/Invoices';
import Calendar from './pages/Calendar';
import Payments from './pages/Payments';
import Announcements from './pages/Announcements';
import Screening from './pages/Screening';
import Leases from './pages/Leases';
import Documents from './pages/Documents';
import Maintenance from './pages/Maintenance';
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
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="houses" element={<Houses />} />
        <Route path="tenants" element={<Tenants />} />
        <Route path="invoices" element={<Invoices />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="payments" element={<Payments />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="screening" element={<Screening />} />
        <Route path="leases" element={<Leases />} />
        <Route path="documents" element={<Documents />} />
        <Route path="maintenance" element={<Maintenance />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
