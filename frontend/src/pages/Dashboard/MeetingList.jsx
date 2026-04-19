import { MeetingCard } from './MeetingCard';

/**
 * MeetingList component
 * Renders meetings grouped by status (live, upcoming, past)
 * Also handles loading, error, and empty states
 */
export function MeetingList({ meetings, loading, error }) {
  const now = new Date();

  // Filter meetings by status
  const live = meetings.filter((m) => {
    const start = new Date(m.start.dateTime);
    const end = new Date(m.end.dateTime);
    return start <= now && end >= now;
  });

  const upcoming = meetings.filter((m) => new Date(m.start.dateTime) > now);

  const past = meetings.filter((m) => new Date(m.end.dateTime) < now);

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
          <p>No meetings found. Try a wider date range.</p>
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
            <section>
              <div className="section-label">Upcoming</div>
              {upcoming.map((m) => (
                <MeetingCard key={m.id} meeting={m} />
              ))}
            </section>
          )}

          {past.length > 0 && (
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
