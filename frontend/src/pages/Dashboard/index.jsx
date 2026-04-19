import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMeetings } from './useMeetings';
import { TopBar } from './TopBar';
import { StatsRow } from './StatsRow';
import { MeetingList } from './MeetingList';
import '../Dashboard.css';

/**
 * Dashboard component
 * Main layout component that orchestrates all sub-components
 */
export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { meetings, stats, loading, error, days, setDays, fetchMeetings } =
    useMeetings();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="dash">
      <TopBar user={user} onLogout={handleLogout} />

      <div className="toolbar">
        <h2 className="toolbar-title">Your Calendar</h2>
        <div className="range-btns">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              className={`btn-range ${days === d ? 'active' : ''}`}
              onClick={() => setDays(d)}
            >
              {d} days
            </button>
          ))}
        </div>
        <button
          className="btn-refresh"
          onClick={() => fetchMeetings(days)}
          disabled={loading}
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path
              d="M11 6.5A4.5 4.5 0 1 1 6.5 2a4.47 4.47 0 0 1 3.18 1.32"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M9.68 1v2.32H12"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      <StatsRow stats={stats} />

      <MeetingList meetings={meetings} loading={loading} error={error} />
    </div>
  );
}
