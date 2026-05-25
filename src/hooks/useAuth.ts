import { useCallback, useState } from 'react';
import * as api from '../api';

export function useAuth() {
  const [user, setUser] = useState<api.User | null>(null);
  const [error, setError] = useState<string | null>(null);

  const register = useCallback(async (username: string, password: string) => {
    setError(null);
    try {
      const u = await api.register(username, password);
      setUser(u);
    } catch (e) {
      setError(String(e));
      throw e;
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setError(null);
    try {
      const u = await api.login(username, password);
      setUser(u);
    } catch (e) {
      setError(String(e));
      throw e;
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setError(null);
  }, []);

  return { user, error, register, login, logout };
}
