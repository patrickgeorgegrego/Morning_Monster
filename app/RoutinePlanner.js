'use client';
import { useEffect, useState } from 'react';
import { CHORES } from '../lib/chores';
import { isoDay } from '../lib/progress';
import { uiSound, unlockSound } from '../lib/sound';

const TIME_OPTIONS = [10, 15, 25, 40];
const ENERGY_OPTIONS = [
  { id: 'low', label: 'Low' },
  { id: 'normal', label: 'Normal' },
  { id: 'turbo', label: 'Turbo' },
];

export default function RoutinePlanner({
  progress,
  ready,
  level,
  difficultyLabel,
  onSaveStory,
  onSavePlan,
}) {
  const todayIso = isoDay();
  const [storyBusy, setStoryBusy] = useState(false);
  const [planBusy, setPlanBusy] = useState(false);
  const [minutes, setMinutes] = useState(progress.plan?.minutes || 15);
  const [energy, setEnergy] = useState(progress.plan?.energy || 'normal');
  const [storyOpen, setStoryOpen] = useState(true);
  const [plannerOpen, setPlannerOpen] = useState(false);

  const story = progress.story?.date === todayIso ? progress.story : null;
  const activePlan = progress.plan?.date === todayIso ? progress.plan : null;

  async function fetchStory() {
    setStoryBusy(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'story',
          level,
          streak: progress.streak,
          doneCount: progress.done.length,
          totalBosses: CHORES.length + (progress.customChores?.length || 0),
          difficultyLabel,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onSaveStory({ ...data, date: todayIso });
      }
    } catch {}
    setStoryBusy(false);
  }

  useEffect(() => {
    if (ready && !story && !storyBusy) {
      fetchStory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, todayIso]);

  async function generatePlan() {
    unlockSound();
    uiSound();
    setPlanBusy(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'plan',
          minutes,
          energy,
          doneIds: progress.done,
          customChores: progress.customChores || [],
          difficultyLabel,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onSavePlan({ ...data, minutes, energy, date: todayIso });
      }
    } catch {}
    setPlanBusy(false);
  }

  return (
    <div className="ai-widgets-stack">
      {/* Story Mode Widget */}
      <section className="panel story-widget">
        <div className="widget-head-row">
          <button
            type="button"
            className="widget-toggle-btn"
            onClick={() => setStoryOpen((v) => !v)}
          >
            <span className="element-pill">
              STORY MODE · CH.{story?.chapterNumber || Math.max(1, progress.streak + level)}
            </span>
            <strong>{story ? story.title : 'Writing Today’s Chapter…'}</strong>
          </button>
          <button
            type="button"
            className="btn-micro"
            onClick={() => {
              unlockSound();
              uiSound();
              fetchStory();
            }}
            disabled={storyBusy}
          >
            {storyBusy ? '…' : '↻'}
          </button>
        </div>

        {storyOpen && story && (
          <div className="story-body">
            <p className="story-text">{story.text}</p>
            <div className="story-foot">
              <span>{story.mood}</span>
              <span>{story.simulated ? 'Offline Chronicle' : 'Gemini AI Chapter'}</span>
            </div>
          </div>
        )}
      </section>

      {/* Routine Planner Widget */}
      <section className="panel planner-widget">
        <div className="widget-head-row">
          <button
            type="button"
            className="widget-toggle-btn"
            onClick={() => setPlannerOpen((v) => !v)}
          >
            <span className="element-pill">AI ROUTINE PLANNER</span>
            <strong>
              {activePlan
                ? `${activePlan.selectedIds.length} Bosses · ${activePlan.totalMinutes}m Route Active`
                : 'Order Chores to Fit Your Time'}
            </strong>
          </button>
          <span className="rank-tag">{plannerOpen ? '▲' : '▼'}</span>
        </div>

        {plannerOpen && (
          <div className="planner-body">
            <div className="planner-row">
              <span className="planner-label">TIME AVAILABLE</span>
              <div className="chip-group">
                {TIME_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`preset-chip ${minutes === t ? 'active' : ''}`}
                    onClick={() => setMinutes(t)}
                  >
                    {t}m
                  </button>
                ))}
              </div>
            </div>

            <div className="planner-row">
              <span className="planner-label">ENERGY</span>
              <div className="chip-group">
                {ENERGY_OPTIONS.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    className={`preset-chip ${energy === e.id ? 'active' : ''}`}
                    onClick={() => setEnergy(e.id)}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="planner-actions">
              <button
                type="button"
                className="btn-alarm"
                onClick={generatePlan}
                disabled={planBusy || progress.done.length >= CHORES.length + (progress.customChores?.length || 0)}
              >
                {planBusy ? 'PLANNING…' : 'PLAN MY RAID'}
              </button>
              {activePlan && (
                <button
                  type="button"
                  className="btn-micro"
                  onClick={() => onSavePlan(null)}
                >
                  RESET ORDER
                </button>
              )}
            </div>

            {activePlan && <p className="planner-note">⚡ {activePlan.note}</p>}
          </div>
        )}
      </section>
    </div>
  );
}
