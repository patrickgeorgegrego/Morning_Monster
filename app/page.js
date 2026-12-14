'use client';
import { useEffect, useState } from 'react';
import Alarm from './Alarm';
import Quest from './Quest';
import RoutinePlanner from './RoutinePlanner';
import WeeklyReportModal from './WeeklyReportModal';
import MonsterDiaryModal from './MonsterDiaryModal';
import { CHORES } from '../lib/chores';
import {
  addWin,
  getDifficultyConfig,
  isoDay,
  load,
  recordFail,
  savePlan,
  saveStory,
} from '../lib/progress';
import { setMuted, uiSound, unlockSound } from '../lib/sound';

const RANKS = [
  'Dawn Initiate',
  'Sunblade Squire',
  'Ember Striker',
  'Raid Vanguard',
  'Solar Captain',
  'Mythic Conqueror',
];

export default function Home() {
  const [chore, setChore] = useState(null);
  const [started, setStarted] = useState(false);
  const [progress, setProgress] = useState({
    xp: 0,
    streak: 0,
    done: [],
    difficulty: { tier: 1, winStreak: 0, failCount: 0 },
    history: {},
    diary: [],
    story: null,
    plan: null,
  });
  const [soundOff, setSoundOff] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showDiary, setShowDiary] = useState(false);

  useEffect(() => {
    setProgress(load());
    setHydrated(true);
  }, []);

  const level = Math.floor(progress.xp / 500) + 1;
  const levelXp = progress.xp % 500;
  const levelPct = (levelXp / 500) * 100;
  const rankTitle = RANKS[Math.min(RANKS.length - 1, level - 1)];
  const difficulty = getDifficultyConfig(progress.difficulty?.tier);

  const ringRadius = 29;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - levelXp / 500);
  const clearedCount = progress.done.length;

  const todayIso = isoDay();
  const activePlan = progress.plan?.date === todayIso ? progress.plan : null;

  // Order chores according to today's AI Routine Plan if active
  const orderedChores = activePlan?.order?.length
    ? [...CHORES].sort((a, b) => {
        const ia = activePlan.order.indexOf(a.id);
        const ib = activePlan.order.indexOf(b.id);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
    : CHORES;

  function toggleAudio() {
    const next = !soundOff;
    setSoundOff(next);
    setMuted(next);
    if (!next) {
      unlockSound();
      uiSound();
    }
  }

  return (
    <main className="raid-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-crest" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M14.5 3.5L20.5 3.5L20.5 9.5L10.5 19.5L4.5 13.5L14.5 3.5Z"
                stroke="#ff9b66"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M3 21L7.5 16.5" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h1 className="brand-title">Morning Raid</h1>
            <p className="brand-sub">Dawn Boss Protocol</p>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="icon-pill"
            onClick={() => {
              unlockSound();
              uiSound();
              setShowReport(true);
            }}
            title="Weekly Report"
          >
            <span>📊</span>
            <span>STATS</span>
          </button>

          <button
            type="button"
            className="icon-pill"
            onClick={() => {
              unlockSound();
              uiSound();
              setShowDiary(true);
            }}
            title="Monster Diary"
          >
            <span>📖</span>
            <span>{progress.diary?.length || 0}</span>
          </button>

          <button
            type="button"
            className="icon-pill"
            onClick={toggleAudio}
            aria-pressed={soundOff}
            title="Toggle Audio"
          >
            <span>{soundOff ? '🔇' : '🔊'}</span>
          </button>
        </div>
      </header>

      <section className="panel hero-widget">
        <div className="hero-top">
          <div className="level-ring-wrap" aria-label={`Level ${level}`}>
            <svg className="level-ring-svg" viewBox="0 0 68 68">
              <defs>
                <linearGradient id="xpGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ff6b4a" />
                  <stop offset="100%" stopColor="#fbbf24" />
                </linearGradient>
              </defs>
              <circle className="level-ring-track" cx="34" cy="34" r={ringRadius} />
              <circle
                className="level-ring-fill"
                cx="34"
                cy="34"
                r={ringRadius}
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="level-core">
              <small>LVL</small>
              <strong>{level}</strong>
            </div>
          </div>

          <div className="hero-meta">
            <div className="hero-rank-row">
              <span className="rank-title">{rankTitle}</span>
              <span className="streak-badge">🔥 {progress.streak}D</span>
            </div>
            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${levelPct}%` }} />
            </div>
            <div className="xp-stats-row">
              <span>{progress.xp} XP</span>
              <span className="diff-badge">
                ⚔️ {difficulty.label} (T{difficulty.tier})
              </span>
            </div>
          </div>
        </div>

        <div className="raid-progress-strip">
          <div className="raid-pips" aria-label={`${clearedCount} of ${CHORES.length} bosses defeated`}>
            {CHORES.map((c) => (
              <span
                key={c.id}
                className={`raid-pip ${progress.done.includes(c.id) ? 'cleared' : ''}`}
              />
            ))}
          </div>
          <span className="raid-count">
            {clearedCount} / {CHORES.length} SLAIN
          </span>
        </div>
      </section>

      <Alarm silenced={started} />

      {chore ? (
        <Quest
          chore={chore}
          difficulty={difficulty}
          soundOff={soundOff}
          onBefore={() => setStarted(true)}
          onWin={(xp, meta) => setProgress((p) => addWin(p, chore.id, xp, meta))}
          onFail={() => setProgress((p) => recordFail(p))}
          onExit={() => {
            setChore(null);
            setStarted(false);
          }}
        />
      ) : (
        <>
          <RoutinePlanner
            progress={progress}
            ready={hydrated}
            level={level}
            difficultyLabel={difficulty.label}
            onSaveStory={(story) => setProgress((p) => saveStory(p, story))}
            onSavePlan={(plan) => setProgress((p) => savePlan(p, plan))}
          />

          {clearedCount === CHORES.length && (
            <div className="conquered-banner" role="status">
              <span style={{ fontSize: 28 }}>🏆</span>
              <div>
                <strong>MORNING CONQUERED!</strong>
                <span>All {CHORES.length} dawn bosses defeated. Your streak lives on.</span>
              </div>
            </div>
          )}

          <div className="section-head">
            <h2>Active Boss Encounters</h2>
            <span>
              +{Math.round(150 * difficulty.xpMultiplier)} XP SPEED CLEAR
            </span>
          </div>

          <div className="boss-list">
            {orderedChores.map((c) => {
              const defeated = progress.done.includes(c.id);
              const planStep = activePlan?.selectedIds?.indexOf(c.id);
              const inPlan = planStep !== undefined && planStep >= 0;

              return (
                <button
                  key={c.id}
                  type="button"
                  className={`boss-card ${defeated ? 'defeated' : ''} ${inPlan && !defeated ? 'planned' : ''}`}
                  style={{ '--boss-accent': c.accent, '--boss-glow': c.glow }}
                  disabled={defeated}
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setChore(c);
                  }}
                >
                  <div className="boss-thumb-frame">
                    <img className="boss-thumb-img" src={c.image} alt={c.monster} />
                    {defeated && <span className="boss-slain-stamp">SLAIN</span>}
                  </div>

                  <div className="boss-info">
                    <div className="boss-tags">
                      {inPlan && !defeated && (
                        <span className="plan-step-pill">STEP #{planStep + 1}</span>
                      )}
                      <span className="element-pill">{c.element}</span>
                      <span className="rank-tag">{c.estMinutes}m</span>
                    </div>
                    <h3 className="boss-name">{c.monster}</h3>
                    <p className="boss-chore">{c.name}</p>
                    <p className="boss-taunt">{c.taunt}</p>
                  </div>

                  <div className="boss-cta">
                    {defeated ? (
                      <span className="slain-pill">✓ CLEARED</span>
                    ) : (
                      <>
                        <span className="xp-pill">
                          +{Math.round(150 * difficulty.xpMultiplier)} XP
                        </span>
                        <span className="raid-arrow">RAID →</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {showReport && (
        <WeeklyReportModal progress={progress} onClose={() => setShowReport(false)} />
      )}
      {showDiary && (
        <MonsterDiaryModal diary={progress.diary} onClose={() => setShowDiary(false)} />
      )}
    </main>
  );
}
