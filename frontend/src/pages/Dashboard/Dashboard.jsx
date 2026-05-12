import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMeetings } from './hooks/useMeetings';
import { TopBar } from './TopBar';
import { StatsRow } from './StatsRow';
import { MeetingList } from './MeetingList';
import { Calendar } from './Calendar';
import './Dashboard.css';

/**
 * Dashboard component
 * Main layout component that orchestrates all sub-components
 */
export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { meetings, stats, loading, error, days, setDays, fetchMeetings } =
    useMeetings();
  const [selectedDates, setSelectedDates] = useState([]);
  const [filterMode, setFilterMode] = useState('none'); // 'none', 'date', 'week'
  const [showCalendar, setShowCalendar] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleDateSelect = (dates, mode) => {
    setSelectedDates(dates);
    setFilterMode(dates.length > 0 ? mode : 'none');
    
    // If calendar filter is active and includes past dates, fetch with past included
    if (dates.length > 0) {
      const hasPastDates = dates.some(d => {
        const selectedDate = new Date(d);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return selectedDate < today;
      });
      
      if (hasPastDates) {
        // Request with includePast flag when past dates are selected
        fetchMeetings(days, true);
      }
    } else {
      // Clear past meetings when filter is cleared
      fetchMeetings(days, false);
    }
  };

  // Helper to extract date from dateTime string
  const getDateFromDateTime = (dateTimeStr) => {
    // Extract just the date part (YYYY-MM-DD) from ISO datetime string
    return dateTimeStr.split('T')[0];
  };

  // Filter meetings based on selected dates
  const filteredMeetings = selectedDates.length > 0
    ? meetings.filter((m) => {
        const meetingDate = getDateFromDateTime(m.start.dateTime);
        return selectedDates.includes(meetingDate);
      })
    : meetings;

  return (
    <div className="dash">
      <TopBar user={user} onLogout={handleLogout} />

      <div className="dash-content">
        <div className="main-content">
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
            <button
              className="btn-calendar"
              onClick={() => setShowCalendar(!showCalendar)}
              title="Open calendar picker"
            >
              📅 {selectedDates.length > 0 ? `${selectedDates.length}` : 'Calendar'}
            </button>
          </div>

          <StatsRow stats={stats} />

          <MeetingList 
            meetings={filteredMeetings} 
            loading={loading} 
            error={error}
            hasFilter={selectedDates.length > 0}
          />
        </div>
      </div>

      {showCalendar && (
        <div className="calendar-overlay" onClick={() => setShowCalendar(false)}>
          <div className="calendar-modal" onClick={(e) => e.stopPropagation()}>
            <button 
              className="calendar-close"
              onClick={() => setShowCalendar(false)}
              title="Close calendar"
            >
              ✕
            </button>
            <Calendar 
              onDateSelect={handleDateSelect} 
              selectedDates={selectedDates}
              onClose={() => setShowCalendar(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
