import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, endpoints } from '../api/client.js';
import { useAuth } from './useAuth.jsx';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);

  const reload = useCallback(async () => {
    const r = await api.get(endpoints.settings, { silent: true });
    setSettings(r.data);
    return r.data;
  }, []);

  const save = useCallback(async (next) => {
    const r = await api.put(endpoints.settings, next);
    setSettings(r.data);
    return r.data;
  }, []);

  useEffect(() => {
    if (!user) { setSettings(null); return; }
    reload().catch(() => {});
  }, [user, reload]);

  return (
    <SettingsContext.Provider value={{ settings, reload, save }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
