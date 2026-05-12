import { MeetingCard } from '../MeetingCard';
import './MeetingList.css';

/**
 * MeetingList component
 * Renders meetings grouped by date, with status categories
 * Also handles loading, error, and empty states
 */
export function MeetingList({ meetings, loading, error, hasFilter = false }) {
  const now = new Date();

  // Helper to get date key (YYYY-MM-DD)
  const getDateKey = (date) => {
    return date.toLocaleDateString('en-CA'); // Format: YYYY-MM-DD
  };

  // Helper to get formatted date label
  const formatDateLabel = (dateStr) => {
    const date = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const dateToCheck = new Date(date);
    dateToCheck.setHours(0, 0, 0, 0);

    if (dateToCheck.getTime() === today.getTime()) {
      return 'Today';
    } else if (dateToCheck.getTime() === tomorrow.getTime()) {
      return 'Tomorrow';
    } else {
      return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }
  };

  // Filter meetings by status
  const live = meetings.filter((m) => {
    const start = new Date(m.start.dateTime);
    const end = new Date(m.end.dateTime);
    return start <= now && end >= now;
  });

  const upcoming = meetings.filter((m) => new Date(m.start.dateTime) > now);

  const past = meetings.filter((m) => new Date(m.end.dateTime) < now);

  // Group upcoming meetings by date
  const upcomingByDate = upcoming.reduce((acc, meeting) => {
    const dateKey = getDateKey(new Date(meeting.start.dateTime));
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(meeting);
    return acc;
  }, {});

  // Sort dates
  const sortedDates = Object.keys(upcomingByDate).sort();

  return (
    <div className="meetings-area">
      {error && (
        <div className="error-banner">
          <strong>Error:</strong> {error}
          <br />
          <small>
            Check that Calendars.Read permission is granted in Azure Portal.
          </small>
        </div>
      )}

      {loading && !error && (
        <div className="state-box">
          <div className="spinner" />
          <p>Fetching your calendar…</p>
        </div>
      )}

      {!loading && !error && meetings.length === 0 && (
        <div className="state-box">
          <svg
            width="48"
            height="48"
            viewBox="0 0 48 48"
            fill="none"
            opacity="0.3"
          >
            <rect x="8" y="12" width="32" height="28" rx="4" stroke="currentColor" strokeWidth="2" />
            <path
              d="M16 8v8M32 8v8M8 22h32"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <p>{hasFilter ? 'No meetings found on selected dates.' : 'No meetings found. Try a wider date range.'}</p>
        </div>
      )}

      {!loading && !error && meetings.length > 0 && (
        <>
          {live.length > 0 && (
            <section>
              <div className="section-label">🔴 Happening now</div>
              {live.map((m) => (
                <MeetingCard key={m.id} meeting={m} />
              ))}
            </section>
          )}

          {upcoming.length > 0 && (
            <>
              {sortedDates.map((dateKey) => (
                <section key={dateKey}>
                  <div className="section-label">{formatDateLabel(dateKey)}</div>
                  {upcomingByDate[dateKey]
                    .sort((a, b) => new Date(a.start.dateTime) - new Date(b.start.dateTime))
                    .map((m) => (
                      <MeetingCard key={m.id} meeting={m} />
                    ))}
                </section>
              ))}
            </>
          )}

          {past.length > 0 && hasFilter && (
            <section>
              <div className="section-label">Past</div>
              {[...past].reverse().map((m) => (
                <MeetingCard key={m.id} meeting={m} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
