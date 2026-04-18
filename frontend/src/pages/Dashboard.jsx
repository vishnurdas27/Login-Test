import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function StatCard({ label, value, color }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color }}>{value ?? '–'}</div>
    </div>
  );
}

function MeetingCard({ meeting }) {
  const now    = new Date();
  const start  = new Date(meeting.start.dateTime + (meeting.start.timeZone === 'UTC' ? 'Z' : ''));
  const end    = new Date(meeting.end.dateTime   + (meeting.end.timeZone   === 'UTC' ? 'Z' : ''));
  const isLive = start <= now && end >= now;
  const isPast = end < now;
  const isTeams = meeting.isOnlineMeeting;
  const joinUrl = meeting.onlineMeeting?.joinUrl || meeting.onlineMeetingUrl;

  const durMin = Math.round((end - start) / 60000);
  const durStr = durMin >= 60 ? `${Math.floor(durMin / 60)}h${durMin % 60 ? ` ${durMin % 60}m` : ''}` : `${durMin}m`;

  const timeStr = start.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const endTime = end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const stripColor = isLive ? '#4fc3f7' : isPast ? '#3a3f52' : '#4caf82';

  return (
    <div className={`meeting-card ${isPast ? 'past' : ''}`}>
      <div className="meeting-strip" style={{ background: stripColor }} />
      <div className="meeting-body">
        <div className="meeting-title">{meeting.subject || 'No title'}</div>
        <div className="meeting-meta">
          {isTeams && isLive && <span className="badge badge-live">● Live</span>}
          {isTeams && !isLive && <span className="badge badge-teams">Teams</span>}
          {isPast  && !isTeams && <span className="badge badge-past">Past</span>}
          {meeting.organizer?.emailAddress?.name && (
            <span className="meta-chip">
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                <circle cx="5.5" cy="3.5" r="2" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M1 10c0-2.21 2.015-4 4.5-4s4.5 1.79 4.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              {meeting.organizer.emailAddress.name}
            </span>
          )}
          {meeting.attendees?.length > 0 && (
            <span className="meta-chip">
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                <circle cx="4" cy="3" r="1.75" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="7.5" cy="3" r="1.5" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M.5 9.5C.5 7.57 2.07 6 4 6s3.5 1.57 3.5 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                <path d="M7.5 6c1.38 0 2.5 1.12 2.5 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              {meeting.attendees.length}
            </span>
          )}
        </div>
        {isTeams && joinUrl && !isPast && (
          <a className="join-btn" href={joinUrl} target="_blank" rel="noopener noreferrer">
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
              <path d="M1 10L10 1M10 1H4M10 1v6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Join meeting
          </a>
        )}
      </div>
      <div className="meeting-time">
        <div className="time-main">{timeStr} – {endTime}</div>
        <div className="time-dur">{durStr}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout, getToken } = useAuth();
  const navigate = useNavigate();

  const [meetings, setMeetings] = useState([]);
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [days,     setDays]     = useState(7);

  const fetchMeetings = useCallback(async (d = days) => {
    setLoading(true); setError(null);
    try {
      const token = getToken();
      const [mRes, sRes] = await Promise.all([
        axios.get(`${API}/meetings?days=${d}`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/meetings/stats?days=${d}`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setMeetings(mRes.data.meetings); setStats(sRes.data);
    } catch (err) {
      if (err.response?.status === 401) { logout(); navigate('/'); }
      else setError(err.response?.data?.error || err.message);
    } finally { setLoading(false); }
  }, [days, getToken, logout, navigate]);

  useEffect(() => { fetchMeetings(days); }, [days]);

  const now      = new Date();
  const live     = meetings.filter(m => { const s = new Date(m.start.dateTime); const e = new Date(m.end.dateTime); return s <= now && e >= now; });
  const upcoming = meetings.filter(m => new Date(m.start.dateTime) > now);
  const past     = meetings.filter(m => new Date(m.end.dateTime)   < now);

  const initials = (user?.name || '?').split(' ').map(w => w[0]).join('').substring(0,2).toUpperCase();

  return (
    <div className="dash">
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-icon">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" fill="#fff"/>
              <path d="M12 7.5h-4A1.5 1.5 0 0 0 6.5 9v4h1.5V9.5H9V13h4.5V9A1.5 1.5 0 0 0 12 7.5z" fill="#fff"/>
              <circle cx="5" cy="5.5" r="1.75" fill="rgba(255,255,255,0.6)"/>
              <path d="M6.5 9H6A1.5 1.5 0 0 0 4.5 10.5V13H6V10.5h.5V9z" fill="rgba(255,255,255,0.6)"/>
            </svg>
          </div>
          Teams Meetings
        </div>
        <div className="topbar-right">
          <div className="user-pill"><div className="avatar">{initials}</div><span className="user-name">{user?.name || user?.email}</span></div>
          <button className="btn-logout" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
        </div>
      </header>

      <div className="toolbar">
        <h2 className="toolbar-title">Your Calendar</h2>
        <div className="range-btns">
          {[7, 14, 30].map(d => (
            <button key={d} className={`btn-range ${days === d ? 'active' : ''}`} onClick={() => setDays(d)}>{d} days</button>
          ))}
        </div>
        <button className="btn-refresh" onClick={() => fetchMeetings(days)} disabled={loading}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M11 6.5A4.5 4.5 0 1 1 6.5 2a4.47 4.47 0 0 1 3.18 1.32" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><path d="M9.68 1v2.32H12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      <div className="stats-row">
        <StatCard label="Total"         value={stats?.total}    color="#4fc3f7" />
        <StatCard label="Upcoming"      value={stats?.upcoming} color="#4caf82" />
        <StatCard label="Teams"         value={stats?.teams}    color="#7b83eb" />
        <StatCard label="Hours"         value={stats?.hours}    color="#f0a040" />
      </div>

      <div className="meetings-area">
        {error && <div className="error-banner"><strong>Error:</strong> {error}<br/><small>Check that Calendars.Read permission is granted in Azure Portal.</small></div>}
        {loading && !error && <div className="state-box"><div className="spinner" /><p>Fetching your calendar…</p></div>}
        {!loading && !error && meetings.length === 0 && (
          <div className="state-box">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" opacity="0.3"><rect x="8" y="12" width="32" height="28" rx="4" stroke="currentColor" strokeWidth="2"/><path d="M16 8v8M32 8v8M8 22h32" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
            <p>No meetings found. Try a wider date range.</p>
          </div>
        )}
        {!loading && !error && meetings.length > 0 && (
          <>
            {live.length > 0 && <section><div className="section-label">🔴 Happening now</div>{live.map(m => <MeetingCard key={m.id} meeting={m} />)}</section>}
            {upcoming.length > 0 && <section><div className="section-label">Upcoming</div>{upcoming.map(m => <MeetingCard key={m.id} meeting={m} />)}</section>}
            {past.length > 0 && <section><div className="section-label">Past</div>{[...past].reverse().map(m => <MeetingCard key={m.id} meeting={m} />)}</section>}
          </>
        )}
      </div>
    </div>
  );
}