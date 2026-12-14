'use client';
import { useEffect, useState } from 'react';
import { alarmSound, uiSound, unlockSound } from '../lib/sound';

const PRESETS = ['06:00', '06:30', '07:00', '07:30'];

function formatRemaining(targetTime) {
  const [h, m] = targetTime.split(':').map(Number);
  const at = new Date();
  at.setHours(h, m, 0, 0);
  if (at <= new Date()) at.setDate(at.getDate() + 1);
  const diffMin = Math.max(1, Math.round((at.getTime() - Date.now()) / 60000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return hrs > 0 ? `T-${hrs}h ${String(mins).padStart(2, '0')}m` : `T-${mins}m`;
}

// Rings only while the app stays open on screen.
export default function Alarm({ silenced }) {
  const [time, setTime] = useState('06:30');
  const [armed, setArmed] = useState(false);
  const [ringing, setRinging] = useState(false);
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!armed) {
      setCountdown('');
      return;
    }
    const [h, m] = time.split(':').map(Number);
    const at = new Date();
    at.setHours(h, m, 0, 0);
    if (at <= new Date()) at.setDate(at.getDate() + 1);
    setCountdown(formatRemaining(time));
    const id = setInterval(() => {
      setCountdown(formatRemaining(time));
      if (Date.now() >= at.getTime()) setRinging(true);
    }, 500);
    return () => clearInterval(id);
  }, [armed, time]);

  useEffect(() => {
    if (!ringing) return;
    const id = setInterval(alarmSound, 900);
    return () => clearInterval(id);
  }, [ringing]);

  // Taking a "before" photo is the only way to stop it.
  useEffect(() => {
    if (silenced && ringing) {
      setRinging(false);
      setArmed(false);
    }
  }, [silenced, ringing]);

  return (
    <section className={`panel alarm-widget ${ringing ? 'ringing' : armed ? 'armed' : ''}`}>
      <div className="alarm-header">
        <span className="alarm-label">
          <span className={`status-dot ${ringing ? 'ringing' : armed ? 'armed' : ''}`} />
          {ringing ? 'BOSS INTRUSION DETECTED' : 'RAID SIREN'}
        </span>
        {armed && !ringing && <span className="alarm-countdown">{countdown} · SCREEN ACTIVE</span>}
        {!armed && !ringing && <span className="rank-tag">STANDBY</span>}
      </div>

      {ringing ? (
        <div className="alarm-alert-body" role="alert">
          <strong>A morning boss has breached the perimeter!</strong>
          <span>Pick any quest below and capture a BEFORE photo to silence the siren.</span>
        </div>
      ) : (
        <>
          <div className="alarm-controls">
            <label className="time-input-wrap" aria-label="Monster alarm time">
              <input
                className="time-input"
                type="time"
                value={time}
                disabled={armed}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <div className="alarm-actions">
              <button
                type="button"
                className="btn-micro"
                onClick={() => {
                  unlockSound();
                  alarmSound();
                }}
                title="Preview siren"
              >
                TEST
              </button>
              <button
                type="button"
                className={`btn-alarm ${armed ? 'armed' : ''}`}
                onClick={() => {
                  unlockSound();
                  uiSound();
                  setArmed(!armed);
                }}
              >
                {armed ? 'DISARM' : 'ARM SIREN'}
              </button>
            </div>
          </div>

          {!armed && (
            <div className="preset-row">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`preset-chip ${time === p ? 'active' : ''}`}
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setTime(p);
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
