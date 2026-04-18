import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token  = params.get('token');
      console.log('[AuthContext] Checking authentication...');
      console.log('[AuthContext] Token from URL:', token ? '✓ Found' : '✗ Not found');
      
      if (token) {
        console.log('[AuthContext] Saving token to localStorage');
        localStorage.setItem('ms_token', token);
        window.history.replaceState({}, '', window.location.pathname);
      }

      const stored = localStorage.getItem('ms_token');
      console.log('[AuthContext] Token in localStorage:', stored ? '✓ Found' : '✗ Not found');
      
      if (stored) {
        console.log('[AuthContext] Verifying token with /auth/me...');
        axios.get(`${API}/auth/me`, { 
          headers: { Authorization: `Bearer ${stored}` },
          timeout: 5000 
        })
          .then(res => {
            console.log('[AuthContext] ✓ Auth verified:', res.data.user);
            setUser(res.data.user);
            setError(null);
          })
          .catch((err) => {
            console.error('[AuthContext] ✗ Auth check failed:', err.response?.status, err.message);
            console.error('[AuthContext] Error response:', err.response?.data);
            localStorage.removeItem('ms_token');
            setError(null);
          })
          .finally(() => setLoading(false));
      } else {
        console.log('[AuthContext] No token found, user is not authenticated');
        setLoading(false);
      }
    } catch (err) {
      console.error('[AuthContext] Error:', err);
      setError(err.message);
      setLoading(false);
    }
  }, []);

  const login = () => { 
    window.location.href = `${API}/auth/login`; 
  };

  const logout = async () => {
    try {
      localStorage.removeItem('ms_token');
      setUser(null);
      await axios.post(`${API}/auth/logout`, {}, { timeout: 5000 }).catch(() => {});
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getToken = () => localStorage.getItem('ms_token');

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