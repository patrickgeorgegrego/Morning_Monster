'use client';
import BossVisual from './BossVisual';

export default function MonsterDiaryModal({ diary = [], onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Monster Diary">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <span className="element-pill">DEFEATED BOSS LOGS</span>
            <h3>Monster Diary</h3>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {diary.length === 0 ? (
          <div className="empty-diary">
            <span>📖</span>
            <strong>No monster complaints yet!</strong>
            <p>Defeat any morning boss to unlock their grumpy diary entry about you.</p>
          </div>
        ) : (
          <div className="diary-list">
            {diary.map((item) => (
              <article
                key={item.id}
                className="diary-entry"
                style={{ '--boss-accent': item.accent || '#ff7a45' }}
              >
                <div className="diary-entry-head">
                  <BossVisual chore={item} className="diary-avatar" />
                  <div className="diary-meta">
                    <strong>{item.monster}</strong>
                    <span>
                      {item.date} · {item.damage} DMG
                      {item.durationSec ? ` · ${item.durationSec}s` : ''}
                    </span>
                  </div>
                </div>
                <p className="diary-quote">“{item.entry}”</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
