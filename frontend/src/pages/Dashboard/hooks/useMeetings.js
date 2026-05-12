import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../api';
import { useAuth } from '../../../context/AuthContext';
import { DEFAULT_DAYS_RANGE } from '../../../constants';

/**
 * Custom hook for managing meetings data
 * Handles fetching, refreshing, and state management
 */
export function useMeetings() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [meetings, setMeetings] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(DEFAULT_DAYS_RANGE);

  const fetchMeetings = useCallback(
    async (d = days, includePast = false) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.append('days', d);
        if (includePast) params.append('includePast', 'true');
        
        const [mRes, sRes] = await Promise.all([
          api.get(`/meetings?${params.toString()}`),
          api.get(`/meetings/stats?${params.toString()}`),
        ]);
        setMeetings(mRes.data.meetings);
        setStats(sRes.data);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
        } else {
          setError(err.response?.data?.error || err.message);
        }
      } finally {
        setLoading(false);
      }
    },
    [days, logout, navigate]
  );

  useEffect(() => {
    fetchMeetings(days);
  }, [days, fetchMeetings]);

  return {
    meetings,
    stats,
    loading,
    error,
    days,
    setDays,
    fetchMeetings,
  };
}
