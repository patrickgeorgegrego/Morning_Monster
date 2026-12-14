'use client';
import { useState } from 'react';
import { uiSound, unlockSound, winSound } from '../lib/sound';

export default function SummonBossModal({ onSummon, onClose }) {
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    unlockSound();
    uiSound();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_boss',
          name: name.trim(),
          estMinutes: minutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to summon boss');
      winSound();
      onSummon(data);
      onClose();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Summon Custom Boss">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <span className="element-pill">AI BOSS FORGE</span>
            <h3>Summon Custom Boss</h3>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form className="summon-form" onSubmit={handleSubmit}>
          <label className="summon-field">
            <span>YOUR CHORE OR HABIT</span>
            <input
              type="text"
              placeholder="e.g., Clean my desk, Feed the cat, Stretch 5m..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={48}
              required
            />
          </label>

          <div className="planner-row">
            <span className="planner-label">ESTIMATED TIME</span>
            <div className="chip-group">
              {[2, 5, 10, 15].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`preset-chip ${minutes === m ? 'active' : ''}`}
                  onClick={() => setMinutes(m)}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          {error && <p className="error-banner">{error}</p>}

          <button type="submit" className="cta-primary" disabled={busy || !name.trim()}>
            {busy ? 'FORGING BOSS…' : '⚡ SUMMON WITH AI'}
          </button>
        </form>
      </div>
    </div>
  );
}
