import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register({ name, email, password, experienceLevel }) {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, experienceLevel }),
    });
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    setStoredToken('');
    setUser(null);
  }

  async function updateExperienceLevel(experienceLevel) {
    const data = await apiFetch('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ experienceLevel }),
    });
    setUser(data.user);
  }

  async function addToWatchlist(symbol, name) {
    const data = await apiFetch('/api/auth/watchlist', {
      method: 'POST',
      body: JSON.stringify({ symbol, name }),
    });
    setUser((prev) => (prev ? { ...prev, watchlist: data.watchlist } : prev));
  }

  async function removeFromWatchlist(symbol) {
    const data = await apiFetch(`/api/auth/watchlist/${encodeURIComponent(symbol)}`, {
      method: 'DELETE',
    });
    setUser((prev) => (prev ? { ...prev, watchlist: data.watchlist } : prev));
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateExperienceLevel,
        addToWatchlist,
        removeFromWatchlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
