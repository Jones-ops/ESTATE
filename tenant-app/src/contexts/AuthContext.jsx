import { createContext, useContext, useState, useEffect } from 'react';
import api, { setAccessToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('tenant_user');
    const storedToken = localStorage.getItem('tenant_token');
    if (stored && storedToken) {
      setUser(JSON.parse(stored));
      setAccessToken(storedToken);
    }
    setLoading(false);
  }, []);

  const login = async (houseLabel, pin) => {
    const { data } = await api.post('/auth/tenant/login', { houseLabel, pin });
    setUser(data.user);
    setAccessToken(data.accessToken);
    localStorage.setItem('tenant_user', JSON.stringify(data.user));
    localStorage.setItem('tenant_token', data.accessToken);
    return data;
  };

  const register = async ({ name, phone, email, houseId, pin }) => {
    const { data } = await api.post('/auth/tenant/register', { name, phone, email, houseId: Number(houseId), pin });
    setUser(data.user);
    setAccessToken(data.accessToken);
    localStorage.setItem('tenant_user', JSON.stringify(data.user));
    localStorage.setItem('tenant_token', data.accessToken);
    return data;
  };

  const completeRegistration = async ({ houseId, phone, pin }) => {
    const { data } = await api.post('/auth/tenant/complete', { houseId: Number(houseId), phone, pin });
    setUser(data.user);
    setAccessToken(data.accessToken);
    localStorage.setItem('tenant_user', JSON.stringify(data.user));
    localStorage.setItem('tenant_token', data.accessToken);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    setUser(null);
    setAccessToken(null);
    localStorage.removeItem('tenant_user');
    localStorage.removeItem('tenant_token');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, completeRegistration, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
