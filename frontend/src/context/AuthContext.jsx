import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { TOKEN_KEY, TOKEN_TIMEOUT_MS } from '../constants';

const AuthContext = createContext(null);
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');

      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
        window.history.replaceState({}, '', window.location.pathname);
      }

      const stored = localStorage.getItem(TOKEN_KEY);

      if (stored) {
        axios
          .get(`${API}/auth/me`, {
            headers: { Authorization: `Bearer ${stored}` },
            timeout: TOKEN_TIMEOUT_MS,
          })
          .then((res) => {
            setUser(res.data.user);
            setError(null);
          })
          .catch(() => {
            localStorage.removeItem(TOKEN_KEY);
            setError(null);
          })
          .finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }, []);

  const login = () => { 
    window.location.href = `${API}/auth/login`; 
  };

  const logout = async () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      await axios
        .post(`${API}/auth/logout`, {}, { timeout: TOKEN_TIMEOUT_MS })
        .catch(() => {});
    } catch (err) {
      // Silently handle logout errors
    }
  };

  const getToken = () => localStorage.getItem(TOKEN_KEY);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, getToken, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};