import { AVATAR_NAME_LENGTH } from '../../../constants';
import './TopBar.css';

/**
 * TopBar component
 * Renders header with branding, user info, and sign out button
 */
export function TopBar({ user, onLogout }) {
  const initials = (user?.name || '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .substring(0, AVATAR_NAME_LENGTH)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="brand-icon">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" fill="#fff" />
            <path
              d="M12 7.5h-4A1.5 1.5 0 0 0 6.5 9v4h1.5V9.5H9V13h4.5V9A1.5 1.5 0 0 0 12 7.5z"
              fill="#fff"
            />
            <circle cx="5" cy="5.5" r="1.75" fill="rgba(255,255,255,0.6)" />
            <path
              d="M6.5 9H6A1.5 1.5 0 0 0 4.5 10.5V13H6V10.5h.5V9z"
              fill="rgba(255,255,255,0.6)"
            />
          </svg>
        </div>
        Teams Meetings
      </div>
      <div className="topbar-right">
        <div className="user-pill">
          <div className="avatar">{initials}</div>
          <span className="user-name">{user?.name || user?.email}</span>
        </div>
        <button className="btn-logout" onClick={onLogout}>
          Sign out
        </button>
      </div>
    </header>
  );
}
