import './StatsRow.css';

/**
 * StatCard component
 * Displays a single stat with label and value
 */
function StatCard({ label, value, color }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color }}>
        {value ?? '–'}
      </div>
    </div>
  );
}

/**
 * StatsRow component
 * Renders stats for total, upcoming, teams meetings, and hours
 */
export function StatsRow({ stats }) {
  return (
    <div className="stats-row">
      <StatCard label="Total" value={stats?.total} color="#4fc3f7" />
      <StatCard label="Upcoming" value={stats?.upcoming} color="#4caf82" />
      <StatCard label="Teams" value={stats?.teams} color="#7b83eb" />
      <StatCard label="Hours" value={stats?.hours} color="#f0a040" />
    </div>
  );
}
