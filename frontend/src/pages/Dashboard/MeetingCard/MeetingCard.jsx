/**
 * MeetingCard component
 * Renders a single meeting with time, badges, organizer, and join button
 */
import './MeetingCard.css';

export function MeetingCard({ meeting }) {
  const now = new Date();
  const start = new Date(
    meeting.start.dateTime + (meeting.start.timeZone === 'UTC' ? 'Z' : '')
  );
  const end = new Date(
    meeting.end.dateTime + (meeting.end.timeZone === 'UTC' ? 'Z' : '')
  );

  const isLive = start <= now && end >= now;
  const isPast = end < now;
  const isTeams = meeting.isOnlineMeeting;
  const joinUrl = meeting.onlineMeeting?.joinUrl || meeting.onlineMeetingUrl;

  // Calculate duration
  const durMin = Math.round((end - start) / 60000);
  const durStr =
    durMin >= 60
      ? `${Math.floor(durMin / 60)}h${durMin % 60 ? ` ${durMin % 60}m` : ''}`
      : `${durMin}m`;

  // Format times
  const timeStr = start.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTime = end.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Strip color based on status
  const stripColor = isLive ? '#4fc3f7' : isPast ? '#3a3f52' : '#4caf82';

  return (
    <div className={`meeting-card ${isPast ? 'past' : ''}`}>
      <div className="meeting-strip" style={{ background: stripColor }} />
      <div className="meeting-body">
        <div className="meeting-title">{meeting.subject || 'No title'}</div>
        <div className="meeting-meta">
          {isTeams && isLive && <span className="badge badge-live">● Live</span>}
          {isTeams && !isLive && <span className="badge badge-teams">Teams</span>}
          {isPast && !isTeams && <span className="badge badge-past">Past</span>}
          {meeting.organizer?.emailAddress?.name && (
            <span className="meta-chip">
              <svg
                width="11"
                height="11"
                viewBox="0 0 11 11"
                fill="none"
              >
                <circle
                  cx="5.5"
                  cy="3.5"
                  r="2"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M1 10c0-2.21 2.015-4 4.5-4s4.5 1.79 4.5 4"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
              {meeting.organizer.emailAddress.name}
            </span>
          )}
          {meeting.attendees?.length > 0 && (
            <span className="meta-chip">
              <svg
                width="11"
                height="11"
                viewBox="0 0 11 11"
                fill="none"
              >
                <circle
                  cx="4"
                  cy="3"
                  r="1.75"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <circle
                  cx="7.5"
                  cy="3"
                  r="1.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M.5 9.5C.5 7.57 2.07 6 4 6s3.5 1.57 3.5 3.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M7.5 6c1.38 0 2.5 1.12 2.5 2.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
              {meeting.attendees.length}
            </span>
          )}
        </div>
        {isTeams && joinUrl && !isPast && (
          <a
            className="join-btn"
            href={joinUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
              <path
                d="M1 10L10 1M10 1H4M10 1v6"
                stroke="#fff"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Join meeting
          </a>
        )}
      </div>
      <div className="meeting-time">
        <div className="time-main">
          {timeStr} – {endTime}
        </div>
        <div className="time-dur">{durStr}</div>
      </div>
    </div>
  );
}
