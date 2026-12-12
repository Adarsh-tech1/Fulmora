import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, refreshAccessToken, setAccessToken } from '../../services/api.js';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      await refreshAccessToken();
      const profile = await api.get('/auth/profile');
      setUser(profile.data.data.user);
    } catch { setAccessToken(null); setUser(null); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const login = async (path, values) => {
    const { data } = await api.post(`/auth/${path}`, values);
    setAccessToken(data.data.accessToken);
    setUser(data.data.user);
  };
  const logout = async () => {
    try { await api.post('/auth/logout'); } finally { setAccessToken(null); setUser(null); }
  };
  const updateProfile = async (values) => {
    const { data } = await api.put('/auth/profile', values);
    setUser(data.data.user);
    return data.data.user;
  };
  const value = useMemo(() => ({ user, loading, login, logout, refresh, updateProfile }), [user, loading, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
