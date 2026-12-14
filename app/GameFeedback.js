'use client';

export function FloatingRewards({ toasts = [] }) {
  if (!toasts.length) return null;
  return (
    <div className="floating-rewards-layer" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`float-pill ${t.kind || 'xp'}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function AchievementBanner({ achievements = [], onDismiss }) {
  if (!achievements.length) return null;
  return (
    <div className="achievement-toast-stack" role="status">
      {achievements.map((ach) => (
        <div key={ach.id} className="achievement-toast">
          <span className="ach-toast-icon">{ach.icon}</span>
          <div className="ach-toast-body">
            <small>ACHIEVEMENT UNLOCKED · {ach.rarity}</small>
            <strong>{ach.name}</strong>
            <span>{ach.description}</span>
          </div>
          <button
            type="button"
            className="btn-close-mini"
            onClick={() => onDismiss(ach.id)}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

export function LevelUpModal({ level, rankTitle, onClose }) {
  if (!level) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Level Up Celebration">
      <div className="modal-card levelup-card">
        <div className="levelup-burst" aria-hidden="true">✨👑✨</div>
        <span className="element-pill">LEVEL UP!</span>
        <h3>Level {level} Reached</h3>
        <p className="levelup-rank">{rankTitle}</p>
        <p className="levelup-desc">
          Your morning discipline grows stronger. Keep slaying bosses and expanding your realm!
        </p>
        <button type="button" className="cta-primary cta-victory" onClick={onClose}>
          Continue Adventure
        </button>
      </div>
    </div>
  );
}
