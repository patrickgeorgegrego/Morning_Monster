'use client';
import { useState } from 'react';
import { CHORES } from '../lib/chores';
import {
  currentHHMM,
  DEFAULT_HOUSEHOLD_MEMBERS,
  DEFAULT_HOUSEHOLD_TASKS,
  defaultDeadlineHHMM,
  parseClockToTodayMs,
} from '../lib/householdOptimizer';
import { isoDay } from '../lib/progress';
import { coinSound, missSound, uiSound, unlockSound } from '../lib/sound';

const MEMBER_AVATARS = ['🦸', '🧑‍🔧', '🎒', '👵', '🧑‍🍳', '🧒'];
const MEMBER_COLORS = ['#38d9f5', '#a855f7', '#fbbf24', '#2ee59d', '#fb7185', '#ff9b66'];

export default function HouseholdRoutinePanel({
  progress,
  onGenerateRoutine,
  onTaskAction,
  onResetRoutine,
  onStartBossQuest,
}) {
  const todayIso = isoDay();
  const activeRoutine =
    progress.householdRoutine?.date === todayIso ? progress.householdRoutine : null;

  const [deadlineHHMM, setDeadlineHHMM] = useState(
    activeRoutine?.deadlineHHMM || defaultDeadlineHHMM(60)
  );
  const [energy, setEnergy] = useState(activeRoutine?.energy || 'normal');
  const [members, setMembers] = useState(
    activeRoutine?.members || DEFAULT_HOUSEHOLD_MEMBERS
  );
  const [tasks, setTasks] = useState(
    activeRoutine?.schedule?.items || DEFAULT_HOUSEHOLD_TASKS
  );
  const [editingTasks, setEditingTasks] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');

  // Quick Add Activity form state
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskDur, setNewTaskDur] = useState(10);
  const [newTaskMember, setNewTaskMember] = useState('parent');
  const [newTaskAttention, setNewTaskAttention] = useState('continuous');
  const [newTaskPrereq, setNewTaskPrereq] = useState('');
  const [newTaskLocation, setNewTaskLocation] = useState('kitchen');

  // Quick Add Family Member state
  const [newMemberName, setNewMemberName] = useState('');

  function applyWindowPreset(mins) {
    unlockSound();
    uiSound();
    setDeadlineHHMM(defaultDeadlineHHMM(mins));
  }

  function handleAddMember() {
    const clean = newMemberName.trim();
    if (!clean) return;
    unlockSound();
    uiSound();
    const idx = members.length % MEMBER_AVATARS.length;
    setMembers((prev) => [
      ...prev,
      {
        id: `m_${Date.now()}`,
        name: clean,
        avatar: MEMBER_AVATARS[idx],
        color: MEMBER_COLORS[idx],
      },
    ]);
    setNewMemberName('');
  }

  function handleAddTask() {
    const clean = newTaskName.trim();
    if (!clean) return;
    unlockSound();
    uiSound();
    const isSupervised = newTaskAttention === 'intermittent' && newTaskLocation === 'kitchen';
    setTasks((prev) => [
      ...prev,
      {
        id: `task_${Date.now()}`,
        name: clean,
        icon: newTaskAttention === 'background' ? '⚙️' : newTaskAttention === 'intermittent' ? '🍳' : '✨',
        durationMin: Math.max(1, Number(newTaskDur) || 10),
        attentionType: newTaskAttention,
        assignedTo: newTaskMember,
        prerequisites: newTaskPrereq ? [newTaskPrereq] : [],
        startCondition: newTaskPrereq ? 'After prerequisite completes' : 'Ready anytime',
        location: newTaskLocation,
        equipment: 'none',
        supervisionRequired: isSupervised,
        safetyNote: isSupervised ? 'Supervision reminder: check periodically in kitchen.' : '',
        essential: true,
        linkedChoreId: null,
      },
    ]);
    setNewTaskName('');
    setNewTaskPrereq('');
  }

  function updateTaskField(id, patch) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function removeTask(id) {
    setTasks((prev) =>
      prev
        .filter((t) => t.id !== id)
        .map((t) => ({
          ...t,
          prerequisites: (t.prerequisites || []).filter((p) => p !== id),
        }))
    );
  }

  function moveTask(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= tasks.length) return;
    const copy = [...tasks];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setTasks(copy);
  }

  async function handleOptimize() {
    unlockSound();
    uiSound();
    setBusy(true);
    setStatusFeedback('');

    const nowMs = Date.now();
    let deadlineMs = parseClockToTodayMs(deadlineHHMM, new Date(nowMs));
    if (deadlineMs <= nowMs + 60_000) {
      // If user picked an earlier clock time today, treat as tomorrow or minimum 15m window
      deadlineMs += 24 * 60 * 60_000;
      if (deadlineMs - nowMs > 12 * 60 * 60_000) {
        deadlineMs = nowMs + 60 * 60_000;
      }
    }
    const windowMinutes = Math.max(10, Math.min(360, Math.round((deadlineMs - nowMs) / 60_000)));

    let aiNote = '';
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'household',
          tasks,
          members,
          windowMinutes,
          startEpochMs: nowMs,
        }),
      });
      const data = await res.json();
      if (res.ok && data.note) aiNote = data.note;
    } catch {}

    onGenerateRoutine({
      tasks,
      members,
      deadlineHHMM,
      energy,
      windowMinutes,
      startEpochMs: nowMs,
      aiNote,
    });
    setBusy(false);
  }

  function handleAction(taskId, action, extraMin) {
    unlockSound();
    const res = onTaskAction(taskId, action, extraMin);
    if (res?.ok) {
      if (action === 'complete') {
        coinSound();
      } else if (!res.feasible) {
        missSound();
      } else {
        uiSound();
      }
      setStatusFeedback(res.message || '');
    }
  }

  const schedule = activeRoutine?.schedule;
  const items = schedule?.items || [];
  const spanMin = Math.max(1, schedule?.projectedFinishMin || schedule?.windowMinutes || 60);

  return (
    <section className="view-stack" aria-label="Household Deadline">
      <div className="panel view-header-panel">
        <div className="view-head-row">
          <div>
            <span className="element-pill">SMART HOUSEHOLD OPTIMIZER</span>
            <h2 className="view-title">Household Deadline</h2>
          </div>
          {schedule && (
            <span className="saved-badge">
              Saved {schedule.timeSavedMin}m ({schedule.sequentialMinutes}m → {schedule.projectedFinishMin}m)
            </span>
          )}
        </div>
        <p className="view-sub">
          Set your departure deadline, assign family members, and let the engine schedule parallel tasks while protecting task dependencies &amp; kitchen safety.
        </p>
      </div>

      <div className={`hh-workspace-grid ${schedule ? 'has-schedule' : ''}`}>
        {/* Left Column: Setup + Family & Task Editor */}
        <div className="hh-left-col">
          <div className="panel household-panel">
            <div className="hh-setup-bar">
              <div className="hh-deadline-row">
                <label className="hh-field">
                  <span className="planner-label">DEPARTURE / DEADLINE</span>
                  <input
                    type="time"
                    className="hh-time-input"
                    value={deadlineHHMM}
                    onChange={(e) => setDeadlineHHMM(e.target.value)}
                  />
                </label>
                <div className="hh-presets">
                  {[45, 60, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="preset-chip"
                      onClick={() => applyWindowPreset(m)}
                    >
                      +{m}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="planner-row">
                <span className="planner-label">HOUSEHOLD ENERGY</span>
                <div className="chip-group">
                  {[
                    { id: 'low', label: 'Low' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'turbo', label: 'Turbo' },
                  ].map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      className={`preset-chip ${energy === e.id ? 'active' : ''}`}
                      onClick={() => {
                        unlockSound();
                        uiSound();
                        setEnergy(e.id);
                      }}
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="hh-mode-actions">
                <button
                  type="button"
                  className="btn-alarm"
                  onClick={handleOptimize}
                  disabled={busy || tasks.length === 0}
                >
                  {busy ? 'OPTIMIZING…' : activeRoutine ? '↻ RE-OPTIMIZE' : '⚡ OPTIMIZE ROUTINE'}
                </button>
                <button
                  type="button"
                  className="btn-micro"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setEditingTasks((v) => !v);
                  }}
                >
                  {editingTasks ? 'HIDE EDITOR' : `EDIT TASKS (${tasks.length})`}
                </button>
                {activeRoutine && (
                  <button
                    type="button"
                    className="btn-micro"
                    onClick={() => {
                      unlockSound();
                      uiSound();
                      onResetRoutine();
                      setTasks(DEFAULT_HOUSEHOLD_TASKS);
                      setEditingTasks(true);
                      setStatusFeedback('');
                    }}
                  >
                    RESET
                  </button>
                )}
              </div>
            </div>

            {editingTasks && (
              <div className="hh-editor-drawer">
          {/* Family Members */}
          <div className="hh-sub-block">
            <span className="planner-label">HOUSEHOLD MEMBERS</span>
            <div className="hh-members-chips">
              {members.map((m) => (
                <span
                  key={m.id}
                  className="hh-member-pill"
                  style={{ borderColor: m.color }}
                >
                  {m.avatar} {m.name}
                </span>
              ))}
            </div>
            <div className="hh-inline-form">
              <input
                type="text"
                className="rpg-input"
                placeholder="Add family member…"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
              />
              <button type="button" className="btn-micro" onClick={handleAddMember}>
                + MEMBER
              </button>
            </div>
          </div>

          {/* Activity List Editor */}
          <div className="hh-sub-block">
            <div className="hh-editor-head">
              <span className="planner-label">ACTIVITIES, ORDER &amp; ASSIGNMENTS</span>
              <button
                type="button"
                className="btn-micro"
                onClick={() => setTasks(DEFAULT_HOUSEHOLD_TASKS)}
              >
                LOAD MORNING DEMO
              </button>
            </div>

            <div className="hh-task-edit-list">
              {tasks.map((t, idx) => (
                <div key={t.id} className="hh-task-edit-row">
                  <div className="hh-task-edit-top">
                    <span className="hh-order-num">#{idx + 1}</span>
                    <input
                      type="text"
                      className="hh-name-input"
                      value={t.name}
                      onChange={(e) => updateTaskField(t.id, { name: e.target.value })}
                    />
                    <div className="hh-order-btns">
                      <button type="button" className="btn-tiny" onClick={() => moveTask(idx, -1)}>↑</button>
                      <button type="button" className="btn-tiny" onClick={() => moveTask(idx, 1)}>↓</button>
                      <button type="button" className="btn-tiny del" onClick={() => removeTask(t.id)}>✕</button>
                    </div>
                  </div>

                  <div className="hh-task-edit-controls">
                    <select
                      className="hh-select"
                      value={t.assignedTo}
                      onChange={(e) => updateTaskField(t.id, { assignedTo: e.target.value })}
                      aria-label="Assign member"
                    >
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.avatar} {m.name}
                        </option>
                      ))}
                    </select>

                    <label className="dur-input-label">
                      <input
                        type="number"
                        min={1}
                        max={120}
                        className="rpg-input-sm"
                        value={t.durationMin}
                        onChange={(e) =>
                          updateTaskField(t.id, {
                            durationMin: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                      />
                      <span>m</span>
                    </label>

                    <select
                      className="hh-select"
                      value={t.attentionType}
                      onChange={(e) =>
                        updateTaskField(t.id, {
                          attentionType: e.target.value,
                          supervisionRequired: e.target.value === 'intermittent' && t.location === 'kitchen',
                        })
                      }
                      aria-label="Attention type"
                    >
                      <option value="continuous">Full Attention</option>
                      <option value="intermittent">Check-ins (Supervised)</option>
                      <option value="background">Safe Background</option>
                    </select>

                    <label className="hh-ess-check">
                      <input
                        type="checkbox"
                        checked={Boolean(t.essential)}
                        onChange={(e) => updateTaskField(t.id, { essential: e.target.checked })}
                      />
                      <span>Must-do</span>
                    </label>
                  </div>

                  {t.prerequisites?.length > 0 && (
                    <div className="hh-prereq-tags">
                      Depends on:{' '}
                      {t.prerequisites
                        .map((pid) => tasks.find((x) => x.id === pid)?.name || pid)
                        .join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Add Custom Activity */}
            <div className="hh-add-task-box">
              <span className="planner-label">+ ADD CUSTOM ACTIVITY</span>
              <div className="hh-inline-form">
                <input
                  type="text"
                  className="rpg-input"
                  placeholder="Activity name (e.g. Pack school snacks)…"
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                />
                <input
                  type="number"
                  min={1}
                  max={120}
                  className="rpg-input-sm"
                  value={newTaskDur}
                  onChange={(e) => setNewTaskDur(Number(e.target.value) || 5)}
                />
              </div>
              <div className="hh-task-edit-controls">
                <select
                  className="hh-select"
                  value={newTaskMember}
                  onChange={(e) => setNewTaskMember(e.target.value)}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.avatar} {m.name}
                    </option>
                  ))}
                </select>
                <select
                  className="hh-select"
                  value={newTaskAttention}
                  onChange={(e) => setNewTaskAttention(e.target.value)}
                >
                  <option value="continuous">Full Attention</option>
                  <option value="intermittent">Supervised Check-in</option>
                  <option value="background">Safe Background</option>
                </select>
                <select
                  className="hh-select"
                  value={newTaskLocation}
                  onChange={(e) => setNewTaskLocation(e.target.value)}
                >
                  <option value="kitchen">Kitchen</option>
                  <option value="bedroom">Bedroom</option>
                  <option value="bathroom">Bathroom</option>
                  <option value="living_room">Living Room</option>
                  <option value="entryway">Entryway</option>
                </select>
                <select
                  className="hh-select"
                  value={newTaskPrereq}
                  onChange={(e) => setNewTaskPrereq(e.target.value)}
                >
                  <option value="">No prerequisite</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      After: {t.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn-shop-equip" onClick={handleAddTask}>
                  ADD
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
          </div>
        </div>

        {/* Right Column: Live Optimized Household Timeline */}
        <div className="hh-right-col">
          {!schedule ? (
            <div className="panel hh-empty-timeline">
              <span style={{ fontSize: 34 }}>🗓️</span>
              <strong>Ready to Build Your Parallel Household Timeline</strong>
              <p className="view-sub">
                Review your deadline, family member assignments, and activities on the left, then click <strong>⚡ OPTIMIZE ROUTINE</strong> to calculate parallel slots and start/finish times.
              </p>
            </div>
          ) : (
            <div className="hh-live-results">
          {/* Feasibility / Bottleneck Banner */}
          <div className={`hh-feasibility-card ${schedule.feasible ? 'ok' : 'warn'}`}>
            <div className="hh-feas-head">
              <strong>
                {schedule.feasible
                  ? `✅ ON TRACK · Finish ${schedule.projectedFinishClock} (Deadline ${schedule.deadlineClock})`
                  : `⚠️ DEADLINE BOTTLENECK (+${schedule.overrunMin}m over ${schedule.deadlineClock})`}
              </strong>
              <span className="saved-badge">
                Saved {schedule.timeSavedMin}m ({schedule.sequentialMinutes}m → {schedule.projectedFinishMin}m)
              </span>
            </div>

            {activeRoutine.aiNote && <p className="planner-note">🧭 {activeRoutine.aiNote}</p>}

            {schedule.bottlenecks?.length > 0 && (
              <ul className="hh-advice-list warn">
                {schedule.bottlenecks.map((b, i) => (
                  <li key={i}>• {b}</li>
                ))}
              </ul>
            )}

            {schedule.suggestions?.length > 0 && (
              <ul className="hh-advice-list tip">
                {schedule.suggestions.map((s, i) => (
                  <li key={i}>💡 {s}</li>
                ))}
              </ul>
            )}
          </div>

          {statusFeedback && <p className="shop-feedback">{statusFeedback}</p>}

          {/* Multi-Person Visual Parallel Swimlanes */}
          <div className="visual-timeline">
            <div className="tl-axis">
              <span>Start ({currentHHMM()})</span>
              <span>Parallel View</span>
              <span>Finish ({schedule.projectedFinishClock})</span>
            </div>

            {(activeRoutine.members || members).map((mem) => {
              const memItems = items.filter((it) => it.assignedTo === mem.id);
              if (memItems.length === 0) return null;
              return (
                <div key={mem.id} className="tl-lane">
                  <span className="tl-lane-label" style={{ color: mem.color }}>
                    {mem.avatar} {mem.name.toUpperCase()}
                  </span>
                  <div className="tl-track">
                    {memItems.map((it) => {
                      const leftPct = (it.startMin / spanMin) * 100;
                      const widthPct = Math.max(9, (it.durationMin / spanMin) * 100);
                      const statusCls =
                        it.status === 'Completed'
                          ? 'completed'
                          : it.status === 'In progress'
                            ? 'in-progress'
                            : it.overDeadline
                              ? 'over'
                              : '';
                      return (
                        <div
                          key={it.id}
                          className={`tl-block hh-block ${statusCls}`}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            borderColor: mem.color,
                          }}
                          title={`${it.name}: ${it.startClock}–${it.endClock} (${it.status})`}
                        >
                          <span className="tl-block-txt">
                            {it.icon} {it.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Live Activity Timeline Cards */}
          <div className="hh-timeline-cards">
            {items.map((it) => {
              const linkedBoss = it.linkedChoreId
                ? CHORES.find((c) => c.id === it.linkedChoreId)
                : null;
              const statusSlug = it.status.toLowerCase().replace(/\s+/g, '-');
              const prereqNames = (it.prerequisites || [])
                .map((pid) => items.find((x) => x.id === pid)?.name)
                .filter(Boolean);

              return (
                <article
                  key={it.id}
                  className={`hh-item-card status-${statusSlug} ${it.overDeadline ? 'late' : ''}`}
                >
                  <div className="hh-item-top">
                    <div className="hh-item-title">
                      <span className="hh-item-icon">{it.icon}</span>
                      <div>
                        <div className="boss-tags">
                          <span
                            className="hh-member-tag"
                            style={{ color: it.memberColor, borderColor: it.memberColor }}
                          >
                            {it.memberAvatar} {it.memberName}
                          </span>
                          <span className={`hh-status-pill ${statusSlug}`}>
                            {it.status.toUpperCase()}
                          </span>
                          {it.supervisionRequired && (
                            <span className="safety-badge">⚠️ SUPERVISED</span>
                          )}
                        </div>
                        <h4>{it.name}</h4>
                      </div>
                    </div>

                    <div className="hh-clock-box">
                      <strong>
                        {it.startClock} → {it.endClock}
                      </strong>
                      <small>{it.durationMin}m ({it.attentionType})</small>
                    </div>
                  </div>

                  {prereqNames.length > 0 && (
                    <p className="hh-dep-line">🔗 After: {prereqNames.join(', ')}</p>
                  )}
                  {it.safetyNote && (
                    <p className="op-safety-warning">🛡️ {it.safetyNote}</p>
                  )}

                  {it.status !== 'Completed' && (
                    <div className="hh-item-actions">
                      {it.status !== 'In progress' && (
                        <button
                          type="button"
                          className="btn-micro"
                          onClick={() => handleAction(it.id, 'start')}
                        >
                          ▶ START
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-micro"
                        onClick={() => handleAction(it.id, 'delay', 5)}
                        title="Took longer? Add 5 min and recalculate remaining schedule"
                      >
                        +5M DELAY
                      </button>
                      {linkedBoss && !progress.done?.includes(linkedBoss.id) && onStartBossQuest && (
                        <button
                          type="button"
                          className="btn-shop-equip"
                          onClick={() => {
                            unlockSound();
                            uiSound();
                            onStartBossQuest(linkedBoss);
                          }}
                        >
                          ⚔️ BATTLE BOSS
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-shop-buy"
                        onClick={() => handleAction(it.id, 'complete')}
                      >
                        ✓ CONFIRM DONE
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
          )}
        </div>
      </div>
    </section>
  );
}
