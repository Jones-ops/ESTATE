import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/pay', label: 'Pay Rent' },
  { to: '/payments', label: 'Payment History' },
  { to: '/invoices', label: 'Invoices' },
  { to: '/announcements', label: 'Announcements' },
  { to: '/maintenance', label: 'Maintenance' },
  { to: '/documents', label: 'Documents' },
  { to: '/lease', label: 'My Lease' },
  { to: '/profile', label: 'Profile' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-black/40 backdrop-blur-sm">
      <header className="bg-blue-700 text-white shadow-md">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-bold">Tenant Portal</h1>
          <span className="text-sm">{user?.name} | {user?.houseLabel}</span>
          <button onClick={handleLogout} className="text-sm text-red-200 hover:text-red-100">Logout</button>
        </div>
      </header>
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 flex space-x-1 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  isActive ? 'text-blue-700 border-b-2 border-blue-700' : 'text-gray-600 hover:text-blue-600'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main className="max-w-4xl mx-auto p-4">
        <Outlet />
      </main>
    </div>
  );
}
