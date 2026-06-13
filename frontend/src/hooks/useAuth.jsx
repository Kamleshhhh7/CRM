  import { createContext, useCallback, useContext, useEffect, useState } from 'react';
  import { api, endpoints, tokenStore } from '../api/client.js';

  const AuthContext = createContext(null);

  export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const bootstrap = useCallback(async () => {
      const t = tokenStore.get();
      if (!t) { setLoading(false); return; }
      try {
        const r = await api.get(endpoints.me, { silent: true });
        setUser(r.data);
      } catch {
        tokenStore.clear();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }, []);

    useEffect(() => { bootstrap(); }, [bootstrap]);

    const login = useCallback(async (username, password) => {
      const r = await api.post(endpoints.login, { username, password }, { silent: true });
      tokenStore.set(r.data.token);
      setUser(r.data.user);
      return r.data.user;
    }, []);

    const register = useCallback(async (username, password, name) => {
      const r = await api.post(endpoints.register, { username, password, name }, { silent: true });
      tokenStore.set(r.data.token);
      setUser(r.data.user);
      return r.data.user;
    }, []);

    const logout = useCallback(() => {
      tokenStore.clear();
      setUser(null);
    }, []);

    return (
      <AuthContext.Provider value={{ user, loading, login, register, logout }}>
        {children}
      </AuthContext.Provider>
    );
  }

  export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
  }
