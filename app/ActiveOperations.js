'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BACKGROUND_CHORES,
  computeOperationTiming,
  formatClockMMSS,
  formatTimeOfDay,
  getAnyActiveChore,
  getSmartSuggestions,
} from '../lib/timeCombo';
import { alarmSound, chestSound, coinSound, missSound, uiSound, unlockSound } from '../lib/sound';

export default function ActiveOperations({
  progress,
  onStartOp,
  onPauseOp,
  onResumeOp,
  onCancelOp,
  onCompleteOp,
  onCompleteCheckpoint,
  onMarkAlerts,
  onAcceptSuggestion,
  onCompleteQuickMission,
  onStartBossQuest,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [launcherOpen, setLauncherOpen] = useState(true);
  const [customDurations, setCustomDurations] = useState(() => {
    const map = {};
    BACKGROUND_CHORES.forEach((b) => {
      map[b.id] = b.estMinutes;
    });
    return map;
  });
  const [inAppAlerts, setInAppAlerts] = useState([]);
  const [comboSummary, setComboSummary] = useState(null);
  const [opError, setOpError] = useState('');
  const [notifPerm, setNotifPerm] = useState('default');
  const alertSeqRef = useRef(0);
  const notifiedKeysRef = useRef(new Set());

  const activeOps = progress.activeOperations || [];
  const hasRunning = activeOps.some((op) => op.status === 'RUNNING');

  useEffect(() => {
    if (typeof Notification !== 'undefined') {
      setNotifPerm(Notification.permission);
    }
  }, []);

  // Live 1s clock tick based on real wall-clock timestamps
  useEffect(() => {
    if (activeOps.length === 0) return;
    setNowMs(Date.now());
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [activeOps.length]);

  // Trigger checkpoint & completion alerts once per threshold
  useEffect(() => {
    if (!hasRunning) return;
    const updates = [];
    const newAlerts = [];

    for (const op of activeOps) {
      if (op.status !== 'RUNNING') continue;
      const timing = computeOperationTiming(op, nowMs);

      const newlyDueCps = timing.dueCheckpoints.filter(
        (cp) => !cp.triggered && !notifiedKeysRef.current.has(`${op.instanceId}-${cp.id}`)
      );
      const finishKey = `${op.instanceId}-done`;
      const newlyFinished =
        timing.isFinished && !op.finishNotified && !notifiedKeysRef.current.has(finishKey);

      if (newlyDueCps.length > 0 || newlyFinished) {
        updates.push({
          instanceId: op.instanceId,
          finishNotified: newlyFinished ? true : op.finishNotified,
          triggeredCheckpointIds: newlyDueCps.map((c) => c.id),
        });

        newlyDueCps.forEach((cp) => {
          const alertKey = `${op.instanceId}-${cp.id}`;
          notifiedKeysRef.current.add(alertKey);
          alertSeqRef.current += 1;
          const text = `${op.name}: ${cp.label}`;
          newAlerts.push({
            id: `alert-${Date.now()}-${alertSeqRef.current}-${alertKey}`,
            alertKey,
            kind: op.supervisionRequired ? 'safety' : 'checkpoint',
            text,
          });
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(`Morning Raid · ${op.name}`, { body: cp.label });
            } catch {}
          }
        });

        if (newlyFinished) {
          notifiedKeysRef.current.add(finishKey);
          alertSeqRef.current += 1;
          const text = `${op.name} cycle finished! ${op.completionAction}`;
          newAlerts.push({
            id: `alert-${Date.now()}-${alertSeqRef.current}-${finishKey}`,
            alertKey: finishKey,
            kind: 'finish',
            text,
          });
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(`Operation Complete · ${op.name}`, {
                body: op.completionAction,
              });
            } catch {}
          }
        }
      }
    }

    if (updates.length > 0) {
      alarmSound();
      onMarkAlerts(updates);
      setInAppAlerts((prev) => {
        const existingKeys = new Set(prev.map((item) => item.alertKey));
        const uniqueNew = newAlerts.filter((item) => !existingKeys.has(item.alertKey));
        return [...uniqueNew, ...prev].slice(0, 4);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMs, hasRunning]);

  const smart = useMemo(
    () =>
      getSmartSuggestions({
        activeOps,
        doneIds: progress.done || [],
        acceptedIds: progress.acceptedQuickMissions || [],
        completedQuickIds: progress.completedQuickMissions || [],
        nowMs,
      }),
    [activeOps, progress.done, progress.acceptedQuickMissions, progress.completedQuickMissions, nowMs]
  );

  const acceptedQuickList = (progress.acceptedQuickMissions || [])
    .filter((id) => !(progress.completedQuickMissions || []).includes(id))
    .map((id) => getAnyActiveChore(id))
    .filter(Boolean);

  async function requestBrowserNotif() {
    unlockSound();
    uiSound();
    if (typeof Notification === 'undefined') return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
    } catch {}
  }

  function handleStart(bgId) {
    unlockSound();
    setOpError('');
    const res = onStartOp(bgId, customDurations[bgId]);
    if (res?.ok) {
      uiSound();
      setLauncherOpen(false);
    } else {
      missSound();
      setOpError(res?.error || 'Could not start operation.');
    }
  }

  function handleCompleteOp(instanceId) {
    unlockSound();
    const res = onCompleteOp(instanceId);
    if (res?.ok) {
      if (res.comboBonusCoins > 0) {
        chestSound();
      } else {
        coinSound();
      }
      setComboSummary(res.summary);
    } else {
      missSound();
      setOpError(res?.error || 'Could not complete operation.');
    }
  }

  return (
    <section className="view-stack" aria-label="Parallel Operations">
      <div className="panel view-header-panel">
        <div className="ops-header">
          <div>
            <span className="element-pill">TIME COMBO · PARALLEL OPS</span>
            <h2 className="view-title">Parallel Operations</h2>
          </div>
          <div className="ops-header-actions">
            {notifPerm === 'default' && (
              <button
                type="button"
                className="btn-micro"
                onClick={requestBrowserNotif}
                title="Enable Browser Notifications"
              >
                🔔 ENABLE ALERTS
              </button>
            )}
            <button
              type="button"
              className="btn-micro"
              onClick={() => {
                unlockSound();
                uiSound();
                setLauncherOpen((v) => !v);
                setOpError('');
              }}
            >
              {launcherOpen ? 'HIDE LAUNCHER' : 'SHOW LAUNCHER'}
            </button>
          </div>
        </div>

        {/* Time Combo Lifetime Stats Strip */}
        <div className="ops-stats-strip">
          <span>⚡ Time Saved: <strong>{progress.totalTimeSavedMin || 0}m</strong></span>
          <span>🔥 Time Combos: <strong>{progress.timeComboCount || 0}</strong></span>
          <span>⏱️ Running Now: <strong>{activeOps.filter((o) => o.status === 'RUNNING').length}</strong></span>
        </div>
      </div>

      <div className="ops-workspace-grid">
        {/* Left Column: Background Operation Launcher */}
        <div className="ops-left-col">
          {launcherOpen && (
            <div className="panel ops-launcher-panel">
              <div className="ops-sub-head">
                <span className="planner-label">START BACKGROUND OPERATION</span>
                <small className="ops-hint-sub">Customize cycle minutes &amp; earn +10 XP on start</small>
              </div>
              <div className="bg-chore-grid">
                {BACKGROUND_CHORES.map((bg) => (
                  <div
                    key={bg.id}
                    className={`bg-chore-card ${bg.supervisionRequired ? 'safety-critical' : ''}`}
                  >
                    <div className="bg-chore-top">
                      <span className="bg-chore-icon">{bg.icon}</span>
                      <div className="bg-chore-meta">
                        <strong>{bg.name}</strong>
                        <small>
                          {bg.supervisionRequired ? '⚠️ Supervised (Kitchen only)' : '✅ Unattended parallel OK'}
                        </small>
                      </div>
                    </div>
                    <p className="bg-safety-note">{bg.safetyRequirements}</p>
                    <div className="bg-chore-controls">
                      <label className="dur-input-label">
                        <span>Mins:</span>
                        <input
                          type="number"
                          min={1}
                          max={bg.maxMinutes}
                          value={customDurations[bg.id] ?? bg.estMinutes}
                          onChange={(e) =>
                            setCustomDurations((prev) => ({
                              ...prev,
                              [bg.id]: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          className="rpg-input-sm"
                        />
                      </label>
                      <button
                        type="button"
                        className="btn-shop-buy"
                        onClick={() => handleStart(bg.id)}
                      >
                        START (+10 XP)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Timers, Alerts, Accepted Missions & Smart Suggestions */}
        <div className="ops-right-col">
          {/* In-App Notification Fallback Stack */}
          {inAppAlerts.length > 0 && (
            <div className="ops-alerts-stack" role="alert">
              {inAppAlerts.map((a) => (
                <div key={a.id} className={`ops-alert-pill ${a.kind}`}>
                  <span>{a.kind === 'safety' ? '⚠️' : a.kind === 'finish' ? '✅' : '🔔'} {a.text}</span>
                  <button
                    type="button"
                    className="btn-close-mini"
                    onClick={() => setInAppAlerts((prev) => prev.filter((x) => x.id !== a.id))}
                    aria-label="Dismiss alert"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {opError && (
            <p className="error-banner" role="alert">
              {opError}
            </p>
          )}

          {/* Time Combo Completion Summary Card */}
          {comboSummary && (
            <div className="combo-summary-card" role="status">
              <div className="combo-sum-head">
                <strong>
                  {comboSummary.icon} {comboSummary.name} Complete!
                </strong>
                <button
                  type="button"
                  className="btn-close-mini"
                  onClick={() => setComboSummary(null)}
                  aria-label="Close summary"
                >
                  ✕
                </button>
              </div>
              <div className="combo-sum-metrics">
                <span>⏳ Waiting utilized: <strong>{comboSummary.waitingUtilizedMin}m</strong></span>
                <span>⚡ Time saved: <strong>{comboSummary.timeSavedMin}m</strong></span>
                <span>⚔️ Combo chores: <strong>{comboSummary.comboChores.length}</strong></span>
                <span>🎁 Reward: <strong>+{comboSummary.xpEarned} XP · +{comboSummary.coinsEarned} 🪙</strong></span>
              </div>
              {comboSummary.comboBonusCoins > 0 && (
                <p className="combo-bonus-tag">
                  🌟 TIME COMBO BONUS UNLOCKED: +{comboSummary.comboBonusCoins} Bonus Coins!
                </p>
              )}
            </div>
          )}

          <div className="panel operations-section">
            <div className="ops-sub-head">
              <span className="planner-label">RUNNING OPERATIONS &amp; COUNTDOWNS</span>
            </div>

            {activeOps.length === 0 ? (
              <p className="ops-empty-hint">
                No background machines running right now. Launch Washing Machine, Rice Cooker, or Boiling Water on the left to start earning Time Combo rewards!
              </p>
            ) : (
              <div className="ops-cards-list">
                {activeOps.map((op) => {
                  const timing = computeOperationTiming(op, nowMs);
                  const isPaused = op.status === 'PAUSED';
                  const isReady = timing.isFinished;
                  const comboCount = (op.comboActiveIds || []).length;

                  return (
                    <article
                      key={op.instanceId}
                      className={`op-live-card ${isReady ? 'ready' : isPaused ? 'paused' : 'running'} ${
                        op.supervisionRequired ? 'supervised' : ''
                      }`}
                      style={{ '--boss-accent': op.accent || '#38d9f5' }}
                    >
                      <div className="op-live-top">
                        <div className="op-live-id">
                          <span className="op-live-icon">{op.icon}</span>
                          <div>
                            <div className="boss-tags">
                              <span className={`op-status-badge ${isReady ? 'ready' : isPaused ? 'paused' : 'running'}`}>
                                {isReady ? 'READY TO FINISH' : isPaused ? 'PAUSED' : 'RUNNING'}
                              </span>
                              {op.supervisionRequired && (
                                <span className="safety-badge">⚠️ SUPERVISION</span>
                              )}
                              {comboCount > 0 && (
                                <span className="combo-active-pill">
                                  ⚡ TIME COMBO: {comboCount}
                                </span>
                              )}
                            </div>
                            <h3>{op.name}</h3>
                          </div>
                        </div>

                        <div className="op-timer-box">
                          <strong>{formatClockMMSS(timing.remainingSec)}</strong>
                          <small>
                            {isReady ? 'Done!' : `ETA ${formatTimeOfDay(op.expectedFinishAt)}`}
                          </small>
                        </div>
                      </div>

                      <div className="op-progress-track">
                        <div className="op-progress-fill" style={{ width: `${timing.pct}%` }} />
                        {(op.checkpoints || []).map((cp) => (
                          <span
                            key={`${op.instanceId}-dot-${cp.id}`}
                            className={`op-cp-dot ${cp.completed ? 'done' : timing.pct >= cp.atPct ? 'due' : ''}`}
                            style={{ left: `${cp.atPct}%` }}
                            title={cp.label}
                          />
                        ))}
                      </div>

                      {op.checkpoints?.length > 0 && (
                        <div className="op-checkpoints-list">
                          {op.checkpoints.map((cp) => {
                            const isDue = timing.pct >= cp.atPct && !cp.completed;
                            return (
                              <div
                                key={`${op.instanceId}-row-${cp.id}`}
                                className={`op-cp-row ${cp.completed ? 'done' : isDue ? 'due' : ''}`}
                              >
                                <span>
                                  {cp.completed ? '✓' : isDue ? '🔔' : '○'} [{cp.atPct}%] {cp.label}
                                </span>
                                {!cp.completed && isDue && (
                                  <button
                                    type="button"
                                    className="btn-micro"
                                    onClick={() => {
                                      unlockSound();
                                      uiSound();
                                      onCompleteCheckpoint(op.instanceId, cp.id);
                                    }}
                                  >
                                    CHECKED
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {op.supervisionRequired && (
                        <p className="op-safety-warning">⚠️ {op.safetyRequirements}</p>
                      )}

                      {comboCount > 0 && (
                        <div className="op-combo-chored">
                          <span>Completed in window:</span>
                          {op.comboActiveIds.map((c) => (
                            <span key={`${op.instanceId}-combo-${c.choreId}`} className="mess-item-pill">
                              ✓ {c.name} ({c.estMinutes}m)
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="op-controls-row">
                        {!isReady && (
                          <button
                            type="button"
                            className="btn-micro"
                            onClick={() => {
                              unlockSound();
                              uiSound();
                              isPaused ? onResumeOp(op.instanceId) : onPauseOp(op.instanceId);
                            }}
                          >
                            {isPaused ? '▶ RESUME' : '⏸ PAUSE'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-micro"
                          onClick={() => {
                            unlockSound();
                            uiSound();
                            onCancelOp(op.instanceId);
                          }}
                        >
                          CANCEL
                        </button>
                        <button
                          type="button"
                          className="btn-shop-buy"
                          onClick={() => handleCompleteOp(op.instanceId)}
                        >
                          {comboCount > 0 ? 'FINISH (+20 XP & +25 🪙 COMBO!)' : 'MARK COMPLETE'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Accepted Quick Missions in Active Raid */}
            {acceptedQuickList.length > 0 && (
              <div className="accepted-quick-box">
                <span className="planner-label">ACCEPTED PARALLEL MISSIONS</span>
                <div className="accepted-quick-list">
                  {acceptedQuickList.map((q) => (
                    <div key={q.id} className="accepted-quick-row">
                      <span>
                        {q.icon} <strong>{q.name}</strong> ({q.estMinutes}m)
                      </span>
                      <button
                        type="button"
                        className="btn-shop-equip"
                        onClick={() => {
                          unlockSound();
                          const res = onCompleteQuickMission(q.id);
                          if (res?.ok) coinSound();
                        }}
                      >
                        ✓ COMPLETE (+{q.xpReward} XP · +{q.coinReward} 🪙)
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Smart Suggestions ("YOU HAVE X MINUTES AVAILABLE!") */}
            {smart.availableMinutes > 0 && (
              <div className="smart-suggestions-box">
                <div className="smart-head">
                  <strong>⏳ YOU HAVE {smart.availableMinutes} MINUTES AVAILABLE!</strong>
                  <span>Compatible active chores that fit this waiting window:</span>
                </div>
                {smart.safetyRestricted && (
                  <p className="op-safety-warning">🛡️ {smart.restrictedReason}</p>
                )}
                {smart.suggestions.length === 0 ? (
                  <p className="ops-empty-hint">No compatible pending missions fit this short window.</p>
                ) : (
                  <div className="smart-list">
                    {smart.suggestions.map((s) => (
                      <div key={s.id} className="smart-row">
                        <div className="smart-row-info">
                          <span>{s.icon}</span>
                          <div>
                            <strong>{s.name}</strong>
                            <small>
                              {s.estMinutes} min · {s.location.replace('_', ' ')} ·{' '}
                              {s.isDailyBoss ? 'Daily Boss' : `+${s.xpReward} XP / +${s.coinReward} 🪙`}
                            </small>
                          </div>
                        </div>
                        {s.isDailyBoss ? (
                          <button
                            type="button"
                            className="btn-shop-buy"
                            onClick={() => {
                              unlockSound();
                              uiSound();
                              onStartBossQuest(s);
                            }}
                          >
                            RAID NOW
                          </button>
                        ) : s.accepted ? (
                          <span className="slain-pill">IN RAID</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-shop-equip"
                            onClick={() => {
                              unlockSound();
                              uiSound();
                              onAcceptSuggestion(s.id);
                            }}
                          >
                            + ACCEPT
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
