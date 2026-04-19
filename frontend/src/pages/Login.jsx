import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const params = new URLSearchParams(window.location.search);
  const error  = params.get('error');

  const handleClearCache = () => {
    localStorage.removeItem('ms_token');
    window.location.reload();
  };

  return (
    <div className="login-bg">
      <div className="login-glow" />
      <div className="login-card">
        <div className="login-logo">
          <div className="ms-grid">
            <span style={{background:'#f25022'}} />
            <span style={{background:'#7fba00'}} />
            <span style={{background:'#00a4ef'}} />
            <span style={{background:'#ffb900'}} />
          </div>
        </div>
        <h1 className="login-title">Teams Meetings</h1>
        <p className="login-sub">
          Connect your Microsoft account to view, track, and manage your Teams calendar — all in one place.
        </p>
        {error && (
          <div className="login-error">
            ⚠ {decodeURIComponent(error)}
          </div>
        )}
        <button className="btn-signin" onClick={login}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="1" y="1" width="8.5" height="8.5" fill="#f25022"/>
            <rect x="10.5" y="1" width="8.5" height="8.5" fill="#7fba00"/>
            <rect x="1" y="10.5" width="8.5" height="8.5" fill="#00a4ef"/>
            <rect x="10.5" y="10.5" width="8.5" height="8.5" fill="#ffb900"/>
          </svg>
          Sign in with Microsoft
        </button>
        <p className="login-note">
          Requires <code>Calendars.Read</code> &amp; <code>OnlineMeetings.Read</code> permissions
        </p>
        {error && (
          <button
            onClick={handleClearCache}
            className="btn-clear-cache"
          >
            Clear Cache & Retry
          </button>
        )}
      </div>
    </div>
  );
}