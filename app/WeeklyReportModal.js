'use client';
import { getDifficultyConfig, getWeeklyStats } from '../lib/progress';

function formatSecs(sec) {
  if (sec === null || sec === undefined) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export default function WeeklyReportModal({ progress, onClose }) {
  const stats = getWeeklyStats(progress);
  const diff = getDifficultyConfig(progress.difficulty?.tier);
  const mostSkipped = stats.skippedChores[0];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Weekly Raid Report">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <span className="element-pill">7-DAY TELEMETRY</span>
            <h3>Weekly Raid Report</h3>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="report-kpis">
          <div className="kpi-box">
            <small>BEST CLEAR TIME</small>
            <strong>{formatSecs(stats.bestTime)}</strong>
            <span>{stats.bestChore ? stats.bestChore.monster : 'No clears yet'}</span>
          </div>
          <div className="kpi-box">
            <small>WEEKLY XP</small>
            <strong>{stats.totalXp}</strong>
            <span>{stats.totalWins} bosses slain</span>
          </div>
          <div className="kpi-box">
            <small>DIFFICULTY</small>
            <strong>{diff.label}</strong>
            <span>
              Tier {diff.tier}/5 · {diff.winScore}+ win
            </span>
          </div>
        </div>

        <div className="report-section">
          <div className="section-head">
            <h2>Daily Clear Activity</h2>
            <span>MAX 6 / DAY</span>
          </div>
          <div className="week-bars">
            {stats.days.map((d) => {
              const pct = Math.round((d.count / 6) * 100);
              return (
                <div key={d.date} className={`week-col ${d.isToday ? 'today' : ''}`}>
                  <span className="week-val">{d.count}</span>
                  <div className="week-track">
                    <div className="week-fill" style={{ height: `${Math.max(6, pct)}%` }} />
                  </div>
                  <span className="week-day">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="report-section">
          <div className="section-head">
            <h2>Skipped Chores</h2>
            <span>LAST 7 DAYS</span>
          </div>
          <div className="skipped-list">
            {stats.skippedChores.map((c) => (
              <div key={c.id} className="skipped-row">
                <span className="skipped-name">
                  {c.icon} {c.name}
                </span>
                <span className={`skipped-count ${c.skippedCount === 0 ? 'zero' : ''}`}>
                  {c.skippedCount === 0 ? '0 skipped' : `Skipped ${c.skippedCount}d`}
                </span>
              </div>
            ))}
          </div>
          {mostSkipped && mostSkipped.skippedCount > 0 && (
            <p className="coach-inline-tip">
              💡 <strong>AI Insight:</strong> <em>{mostSkipped.name}</em> is your most-skipped chore (
              {mostSkipped.skippedCount}d). Use the Routine Planner to put it #1 tomorrow morning!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
