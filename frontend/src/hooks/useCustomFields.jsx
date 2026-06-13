import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, endpoints } from '../api/client.js';
import { useAuth } from './useAuth.jsx';

const CustomFieldsContext = createContext(null);

export function CustomFieldsProvider({ children }) {
  const { user } = useAuth();
  const [fields, setFields] = useState([]);

  const reload = useCallback(async () => {
    const r = await api.get(endpoints.customFields, { silent: true });
    setFields(r.data);
    return r.data;
  }, []);

  useEffect(() => {
    if (!user) { setFields([]); return; }
    reload().catch(() => {});
  }, [user, reload]);

  const create = useCallback(async (body) => {
    const r = await api.post(endpoints.customFields, body);
    await reload();
    return r.data;
  }, [reload]);

  const update = useCallback(async (id, body) => {
    const r = await api.put(`${endpoints.customFields}/${id}`, body);
    await reload();
    return r.data;
  }, [reload]);

  const remove = useCallback(async (id) => {
    await api.delete(`${endpoints.customFields}/${id}`);
    await reload();
  }, [reload]);

  const byModule = (module) => fields
    .filter(f => f.module === module)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.id - b.id);

  return (
    <CustomFieldsContext.Provider value={{ fields, byModule, reload, create, update, remove }}>
      {children}
    </CustomFieldsContext.Provider>
  );
}

export function useCustomFields() {
  const ctx = useContext(CustomFieldsContext);
  if (!ctx) throw new Error('useCustomFields must be used inside CustomFieldsProvider');
  return ctx;
}
