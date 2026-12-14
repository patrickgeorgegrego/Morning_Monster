'use client';
import { useEffect, useState } from 'react';
import Alarm from './Alarm';
import ArmoryModal from './ArmoryModal';
import BossVisual from './BossVisual';
import MonsterDiaryModal from './MonsterDiaryModal';
import Quest from './Quest';
import RoutinePlanner from './RoutinePlanner';
import SummonBossModal from './SummonBossModal';
import VictoryCardModal from './VictoryCardModal';
import WeeklyReportModal from './WeeklyReportModal';
import { CHORES } from '../lib/chores';
import { getGearBonuses, HERO_GEAR } from '../lib/gear';
import {
  addCustomChore,
  addWin,
  getDifficultyConfig,
  isoDay,
  load,
  recordFail,
  removeCustomChore,
  savePlan,
  saveStory,
  toggleGear,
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
    combo: 0,
    equippedGear: ['broom_blade'],
    customChores: [],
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
  const [showArmory, setShowArmory] = useState(false);
  const [showSummon, setShowSummon] = useState(false);
  const [showCard, setShowCard] = useState(false);

  useEffect(() => {
    setProgress(load());
    setHydrated(true);
  }, []);

  const allChores = [...CHORES, ...(progress.customChores || [])];
  const level = Math.floor(progress.xp / 500) + 1;
  const levelXp = progress.xp % 500;
  const levelPct = (levelXp / 500) * 100;
  const rankTitle = RANKS[Math.min(RANKS.length - 1, level - 1)];
  const difficulty = getDifficultyConfig(progress.difficulty?.tier);
  const gearBonuses = getGearBonuses(progress.equippedGear || []);
  const equippedItems = HERO_GEAR.filter((g) => (progress.equippedGear || []).includes(g.id));

  const ringRadius = 29;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - levelXp / 500);
  const clearedCount = progress.done.length;

  const todayIso = isoDay();
  const activePlan = progress.plan?.date === todayIso ? progress.plan : null;

  const orderedChores = activePlan?.order?.length
    ? [...allChores].sort((a, b) => {
        const ia = activePlan.order.indexOf(a.id);
        const ib = activePlan.order.indexOf(b.id);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
    : allChores;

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
              setShowArmory(true);
            }}
            title="Hero Armory"
          >
            <span>⚔️</span>
            <span>{equippedItems.length}</span>
          </button>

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

        {/* Equipped Gear & Raid Combo Strip */}
        <div className="loadout-strip">
          <button
            type="button"
            className="loadout-pills"
            onClick={() => {
              unlockSound();
              uiSound();
              setShowArmory(true);
            }}
          >
            {equippedItems.length > 0 ? (
              equippedItems.map((item) => (
                <span key={item.id} className="loadout-chip">
                  {item.icon} {item.name}
                </span>
              ))
            ) : (
              <span className="loadout-chip">⚔️ Equip Gear</span>
            )}
          </button>

          <button
            type="button"
            className="btn-micro"
            onClick={() => {
              unlockSound();
              uiSound();
              setShowCard(true);
            }}
            title="Generate Shareable Victory Card"
          >
            🪪 CARD
          </button>
        </div>

        <div className="raid-progress-strip">
          <div className="raid-pips" aria-label={`${clearedCount} of ${allChores.length} bosses defeated`}>
            {allChores.map((c) => (
              <span
                key={c.id}
                className={`raid-pip ${progress.done.includes(c.id) ? 'cleared' : ''}`}
              />
            ))}
          </div>
          <span className="raid-count">
            {progress.combo > 0 ? `⚡${progress.combo}x · ` : ''}
            {clearedCount} / {allChores.length} SLAIN
          </span>
        </div>
      </section>

      <Alarm silenced={started} />

      {chore ? (
        <Quest
          chore={chore}
          difficulty={difficulty}
          gearBonuses={gearBonuses}
          combo={progress.combo || 0}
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

          {clearedCount >= allChores.length && (
            <div className="conquered-banner" role="status">
              <span style={{ fontSize: 28 }}>🏆</span>
              <div style={{ flex: 1 }}>
                <strong>MORNING CONQUERED!</strong>
                <span>All {allChores.length} dawn bosses defeated.</span>
              </div>
              <button
                type="button"
                className="btn-alarm"
                onClick={() => setShowCard(true)}
              >
                SHARE
              </button>
            </div>
          )}

          <div className="section-head">
            <h2>Active Boss Encounters</h2>
            <button
              type="button"
              className="btn-micro"
              onClick={() => {
                unlockSound();
                uiSound();
                setShowSummon(true);
              }}
            >
              + SUMMON BOSS
            </button>
          </div>

          <div className="boss-list">
            {orderedChores.map((c) => {
              const defeated = progress.done.includes(c.id);
              const planStep = activePlan?.selectedIds?.indexOf(c.id);
              const inPlan = planStep !== undefined && planStep >= 0;
              const estXp = Math.round(
                150 *
                  difficulty.xpMultiplier *
                  gearBonuses.xpMultiplier *
                  Math.min(1.6, 1 + (progress.combo || 0) * 0.15)
              );

              return (
                <div key={c.id} className="boss-row-wrap">
                  <button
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
                      <BossVisual chore={c} className="boss-thumb-img" />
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
                          <span className="xp-pill">+{estXp} XP</span>
                          <span className="raid-arrow">RAID →</span>
                        </>
                      )}
                    </div>
                  </button>

                  {c.custom && (
                    <button
                      type="button"
                      className="btn-delete-custom"
                      title="Banish custom boss"
                      onClick={() => setProgress((p) => removeCustomChore(p, c.id))}
                    >
                      ✕
                    </button>
                  )}
                </div>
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
      {showArmory && (
        <ArmoryModal
          progress={progress}
          onToggleGear={(gearId) => setProgress((p) => toggleGear(p, gearId))}
          onClose={() => setShowArmory(false)}
        />
      )}
      {showSummon && (
        <SummonBossModal
          onSummon={(newBoss) => setProgress((p) => addCustomChore(p, newBoss))}
          onClose={() => setShowSummon(false)}
        />
      )}
      {showCard && (
        <VictoryCardModal
          progress={progress}
          level={level}
          rankTitle={rankTitle}
          totalBosses={allChores.length}
          onClose={() => setShowCard(false)}
        />
      )}
    </main>
  );
}
