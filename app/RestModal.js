'use client';
import { useEffect, useState } from 'react';
import { uiSound, unlockSound, winSound } from '../lib/sound';

const REST_SECONDS = 15 * 60;

export default function RestModal({ onClose }) {
  const [remaining, setRemaining] = useState(REST_SECONDS);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (paused || finished) return;
    const endAt = Date.now() + remaining * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setFinished(true);
        winSound();
      }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, finished]);

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const pct = Math.round(((REST_SECONDS - remaining) / REST_SECONDS) * 100);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Sanctuary Rest">
      <div className="modal-card rest-modal-card">
        <div className="rest-glow-orb" aria-hidden="true">
          <span className="rest-moon">🌙</span>
          <span className="rest-fire">🔥</span>
        </div>

        <span className="element-pill">CAMPFIRE SANCTUARY</span>
        <h3 className="rest-headline">ALL RAIDS COMPLETED! YOU DESERVE A REST!</h3>
        <p className="rest-subtext">
          Every morning monster has been vanquished. Settle by the sanctuary fire, breathe deep, and recharge.
        </p>

        <div className="rest-timer-panel">
          <small>{finished ? 'REST COMPLETE' : paused ? 'TIMER PAUSED' : 'REST TIMER'}</small>
          <strong className="rest-clock">
            {mins}:{secs}
          </strong>
          <div className="xp-bar-track">
            <div className="rest-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="rest-actions">
          {!finished && (
            <button
              type="button"
              className="btn-micro"
              onClick={() => {
                unlockSound();
                uiSound();
                setPaused((p) => !p);
              }}
            >
              {paused ? '▶ RESUME' : '⏸ PAUSE'}
            </button>
          )}
          <button
            type="button"
            className="btn-micro"
            onClick={() => {
              unlockSound();
              uiSound();
              setRemaining(REST_SECONDS);
              setFinished(false);
              setPaused(false);
            }}
          >
            ↻ RESET 15M
          </button>
          <button
            type="button"
            className="cta-primary cta-victory"
            onClick={() => {
              unlockSound();
              uiSound();
              onClose();
            }}
          >
            Return to Kingdom
          </button>
        </div>
      </div>
    </div>
  );
}
