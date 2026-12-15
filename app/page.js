'use client';
import { useEffect, useState } from 'react';
import Alarm from './Alarm';
import ActiveOperations from './ActiveOperations';
import ArmoryModal from './ArmoryModal';
import BossVisual from './BossVisual';
import HouseholdRoutinePanel from './HouseholdRoutinePanel';
import MonsterDiaryModal from './MonsterDiaryModal';
import Quest from './Quest';
import StoryWidget from './StoryWidget';
import SummonBossModal from './SummonBossModal';
import VictoryCardModal from './VictoryCardModal';
import WeeklyReportModal from './WeeklyReportModal';
import { CHORES } from '../lib/chores';
import { getGearBonuses, HERO_GEAR } from '../lib/gear';
import { PETS } from '../lib/gameData';
import { HeroAvatar, PetIllustration } from './Artwork';
import { AchievementBanner, FloatingRewards, LevelUpModal } from './GameFeedback';
import DailyChestModal from './DailyChestModal';
import RestModal from './RestModal';
import ShopView from './ShopView';
import KingdomView from './KingdomView';
import PetsView from './PetsView';
import TeamView from './TeamView';
import ProfileView from './ProfileView';
import {
  acceptQuickMission,
  addCustomChore,
  applyWin,
  buildOrUpgradeKingdom,
  canClaimDailyChest,
  cancelBackgroundOperation,
  claimDailyChest,
  claimTeamMission,
  completeBackgroundOperation,
  completeCheckpoint,
  completeQuickMission,
  contributeToTeam,
  createCustomTeam,
  equipItem,
  equipPetAccessory,
  generateHouseholdRoutine,
  getAchievementProgress,
  getDifficultyConfig,
  getLevelInfo,
  getPetStage,
  interactWithPet,
  isoDay,
  joinDemoTeam,
  leaveTeam,
  load,
  markOperationAlerts,
  pauseBackgroundOperation,
  purchaseItem,
  recordFail,
  removeCustomChore,
  resetDemoChores,
  resetHouseholdRoutine,
  resumeBackgroundOperation,
  savePlan,
  saveStory,
  toggleGear,
  selectActivePet,
  startBackgroundOperation,
  unequipSlot,
  unlockPet,
  updateHouseholdTaskStatus,
} from '../lib/progress';
import {
  achievementSound,
  levelUpSound,
  setMuted,
  uiSound,
  unlockSound,
  winSound,
} from '../lib/sound';

const RANKS = [
  'Dawn Initiate',
  'Sunblade Squire',
  'Ember Striker',
  'Raid Vanguard',
  'Solar Captain',
  'Mythic Conqueror',
];

const NAV_TABS = [
  { id: 'raid', label: 'Raid', icon: '⚔️' },
  { id: 'household', label: 'Household Deadline', icon: '🏠' },
  { id: 'operations', label: 'Parallel Operations', icon: '⏱️' },
  { id: 'kingdom', label: 'Kingdom', icon: '🏝️' },
  { id: 'shop', label: 'Shop', icon: '🛒' },
  { id: 'pets', label: 'Pets', icon: '🐾' },
  { id: 'team', label: 'Guild', icon: '🤝' },
  { id: 'profile', label: 'Profile', icon: '🛡️' },
];

export default function Home() {
  const [chore, setChore] = useState(null);
  const [started, setStarted] = useState(false);
  const [activeTab, setActiveTab] = useState('raid');
  const [progress, setProgress] = useState({
    xp: 0,
    coins: 0,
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
    inventory: ['skin_dawn', 'theme_obsidian', 'vfx_classic'],
    equipped: { skin: 'skin_dawn', theme: 'theme_obsidian', accessory: null, victory: 'vfx_classic' },
    pets: {},
    activePet: null,
    kingdom: { buildings: {}, unlockedAreas: ['meadow'] },
    dailyReward: { lastClaimDate: '', streakDay: 0, totalClaims: 0 },
    achievements: {},
    team: null,
    activeOperations: [],
    operationHistory: [],
    acceptedQuickMissions: [],
    completedQuickMissions: [],
    totalTimeSavedMin: 0,
    timeComboCount: 0,
  });
  const [soundOff, setSoundOff] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showDiary, setShowDiary] = useState(false);
  const [showArmory, setShowArmory] = useState(false);
  const [showSummon, setShowSummon] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [showChest, setShowChest] = useState(false);
  const [showRest, setShowRest] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [floatingToasts, setFloatingToasts] = useState([]);
  const [achToasts, setAchToasts] = useState([]);
  const [levelUpCelebration, setLevelUpCelebration] = useState(null);

  useEffect(() => {
    setProgress(load());
    setHydrated(true);
  }, []);

  const allChores = [...CHORES, ...(progress.customChores || [])];
  // Sync active background theme onto document root for full-page ambiance
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = progress.equipped?.theme || 'theme_obsidian';
    }
  }, [progress.equipped?.theme]);

  function pushFloat(text, kind = 'xp') {
    const id = `${Date.now()}-${Math.random()}`;
    setFloatingToasts((prev) => [...prev, { id, text, kind }]);
    setTimeout(() => {
      setFloatingToasts((prev) => prev.filter((item) => item.id !== id));
    }, 1800);
  }

  function triggerRewardEvents({ xpEarned = 0, coinsEarned = 0, leveledUp = false, newLevel = 1, unlockedAchievements = [] }) {
    if (xpEarned > 0) pushFloat(`+${xpEarned} XP`, 'xp');
    if (coinsEarned > 0) {
      setTimeout(() => pushFloat(`+${coinsEarned} 🪙`, 'coin'), 160);
    }
    if (unlockedAchievements?.length > 0) {
      achievementSound();
      setAchToasts((prev) => [...prev, ...unlockedAchievements]);
      setTimeout(() => {
        const ids = new Set(unlockedAchievements.map((a) => a.id));
        setAchToasts((prev) => prev.filter((a) => !ids.has(a.id)));
      }, 6500);
    }
    if (leveledUp) {
      setTimeout(() => {
        levelUpSound();
        setLevelUpCelebration(newLevel);
      }, 350);
    }
  }

  const { level, levelXp, levelPct } = getLevelInfo(progress.xp);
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
  const chestReady = hydrated && canClaimDailyChest(progress);

  const activePetDef = progress.activePet ? PETS.find((p) => p.id === progress.activePet) : null;
  const activePetState = progress.activePet ? progress.pets?.[progress.activePet] : null;
  const activePetStage = activePetDef ? getPetStage(activePetDef, activePetState) : null;

  const achievementList = getAchievementProgress(progress);
  const unlockedAchList = achievementList.filter((a) => a.unlocked);
  const unlockedAchCount = unlockedAchList.length;
  const recentAchievements = unlockedAchList.length
    ? unlockedAchList.slice(-3).reverse()
    : achievementList.slice(0, 3);
  const runningOpsCount = (progress.activeOperations || []).filter(
    (op) => op.status === 'RUNNING'
  ).length;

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
    <main className="raid-shell" data-theme={progress.equipped?.theme || 'theme_obsidian'}>
      <FloatingRewards toasts={floatingToasts} />
      <AchievementBanner
        achievements={achToasts}
        onDismiss={(id) => setAchToasts((prev) => prev.filter((a) => a.id !== id))}
      />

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
            className={`icon-pill chest-pill ${chestReady ? 'ready' : ''}`}
            onClick={() => {
              unlockSound();
              uiSound();
              setShowChest(true);
            }}
            title="Daily Reward Chest"
          >
            <span>🎁</span>
            {chestReady && <span className="chest-dot" aria-label="Reward ready" />}
          </button>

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

      {/* Primary RPG Navigation (hidden while in an active boss encounter) */}
      {!chore && (
        <nav className="rpg-nav" aria-label="Game Sections">
          {NAV_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`rpg-nav-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => {
                unlockSound();
                uiSound();
                setActiveTab(t.id);
              }}
            >
              <span className="nav-ic">{t.icon}</span>
              <span className="nav-lbl">{t.label}</span>
              {t.id === 'operations' && runningOpsCount > 0 && (
                <span className="nav-mini-badge ops">{runningOpsCount}</span>
              )}
              {t.id === 'profile' && unlockedAchCount > 0 && (
                <span className="nav-mini-badge">{unlockedAchCount}</span>
              )}
            </button>
          ))}
        </nav>
      )}

      {chore ? (
        <Quest
          chore={chore}
          difficulty={difficulty}
          gearBonuses={gearBonuses}
          combo={progress.combo || 0}
          soundOff={soundOff}
          activePetId={progress.activePet}
          activePetState={activePetState}
          equippedVictory={progress.equipped?.victory || 'vfx_classic'}
          activeBooster={progress.activeBooster}
          onBefore={() => setStarted(true)}
          onWin={(xp, meta) => {
            const { progress: next, events } = applyWin(progress, chore.id, xp, meta);
            setProgress(next);
            if (events && !events.duplicateBlocked) {
              triggerRewardEvents(events);
            }
            return events;
          }}
          onFail={() => setProgress((p) => recordFail(p))}
          onExit={() => {
            setChore(null);
            setStarted(false);
          }}
        />
      ) : activeTab === 'household' ? (
        <HouseholdRoutinePanel
          progress={progress}
          onGenerateRoutine={(payload) =>
            setProgress((p) => generateHouseholdRoutine(p, payload))
          }
          onTaskAction={(taskId, action, extraMin) => {
            const res = updateHouseholdTaskStatus(progress, taskId, action, extraMin);
            if (res.ok) {
              setProgress(res.next);
              if (res.xpEarned > 0 || res.coinsEarned > 0 || res.unlockedAchievements?.length) {
                triggerRewardEvents({
                  xpEarned: res.xpEarned,
                  coinsEarned: res.coinsEarned,
                  leveledUp: res.leveledUp,
                  newLevel: res.newLevel,
                  unlockedAchievements: res.unlockedAchievements,
                });
              }
            }
            return res;
          }}
          onResetRoutine={() => setProgress((p) => resetHouseholdRoutine(p))}
          onStartBossQuest={(bossChore) => setChore(bossChore)}
        />
      ) : activeTab === 'operations' ? (
        <ActiveOperations
          progress={progress}
          onStartOp={(choreId, customMins) => {
            const res = startBackgroundOperation(progress, choreId, customMins);
            if (res.ok) {
              setProgress(res.next);
              triggerRewardEvents({
                xpEarned: res.xpEarned,
                leveledUp: res.leveledUp,
                newLevel: res.newLevel,
                unlockedAchievements: res.unlockedAchievements,
              });
            }
            return res;
          }}
          onPauseOp={(instanceId) =>
            setProgress((p) => pauseBackgroundOperation(p, instanceId))
          }
          onResumeOp={(instanceId) =>
            setProgress((p) => resumeBackgroundOperation(p, instanceId))
          }
          onCancelOp={(instanceId) =>
            setProgress((p) => cancelBackgroundOperation(p, instanceId))
          }
          onCompleteOp={(instanceId) => {
            const res = completeBackgroundOperation(progress, instanceId);
            if (res.ok) {
              setProgress(res.next);
              triggerRewardEvents({
                xpEarned: res.xpEarned,
                coinsEarned: res.coinsEarned,
                leveledUp: res.leveledUp,
                newLevel: res.newLevel,
                unlockedAchievements: res.unlockedAchievements,
              });
            }
            return res;
          }}
          onCompleteCheckpoint={(instanceId, cpId) =>
            setProgress((p) => completeCheckpoint(p, instanceId, cpId))
          }
          onMarkAlerts={(updates) =>
            setProgress((p) => markOperationAlerts(p, updates))
          }
          onAcceptSuggestion={(quickId) =>
            setProgress((p) => acceptQuickMission(p, quickId))
          }
          onCompleteQuickMission={(quickId) => {
            const res = completeQuickMission(progress, quickId);
            if (res.ok) {
              setProgress(res.next);
              triggerRewardEvents({
                xpEarned: res.xpEarned,
                coinsEarned: res.coinsEarned,
                leveledUp: res.leveledUp,
                newLevel: res.newLevel,
                unlockedAchievements: res.unlockedAchievements,
              });
            }
            return res;
          }}
          onStartBossQuest={(bossChore) => setChore(bossChore)}
        />
      ) : activeTab === 'shop' ? (
        <ShopView
          progress={progress}
          onBuy={(itemId) => {
            const res = purchaseItem(progress, itemId);
            if (res.ok) {
              setProgress(res.next);
              if (res.unlockedAchievements?.length) {
                triggerRewardEvents({ unlockedAchievements: res.unlockedAchievements });
              }
            }
            return res;
          }}
          onEquip={(itemId) => {
            const res = equipItem(progress, itemId);
            if (res.ok) setProgress(res.next);
          }}
        />
      ) : activeTab === 'kingdom' ? (
        <KingdomView
          progress={progress}
          onBuildOrUpgrade={(buildingId) => {
            const res = buildOrUpgradeKingdom(progress, buildingId);
            if (res.ok) {
              setProgress(res.next);
              if (res.unlockedAchievements?.length) {
                triggerRewardEvents({ unlockedAchievements: res.unlockedAchievements });
              }
            }
            return res;
          }}
        />
      ) : activeTab === 'pets' ? (
        <PetsView
          progress={progress}
          onUnlockPet={(petId) => {
            const res = unlockPet(progress, petId);
            if (res.ok) {
              setProgress(res.next);
              if (res.unlockedAchievements?.length) {
                triggerRewardEvents({ unlockedAchievements: res.unlockedAchievements });
              }
            }
            return res;
          }}
          onSelectActive={(petId) => setProgress((p) => selectActivePet(p, petId))}
          onInteractPet={(petId) => setProgress((p) => interactWithPet(p, petId))}
          onEquipAccessory={(petId, accId) => setProgress((p) => equipPetAccessory(p, petId, accId))}
        />
      ) : activeTab === 'team' ? (
        <TeamView
          progress={progress}
          onJoinDemo={(id) => setProgress((p) => joinDemoTeam(p, id))}
          onCreateTeam={(name, emblem) => setProgress((p) => createCustomTeam(p, name, emblem))}
          onLeaveTeam={() => setProgress((p) => leaveTeam(p))}
          onContribute={(amt) => {
            const res = contributeToTeam(progress, amt);
            if (res.ok) {
              setProgress(res.next);
              if (res.unlockedAchievements?.length) {
                triggerRewardEvents({ unlockedAchievements: res.unlockedAchievements });
              }
            }
            return res;
          }}
          onClaimMission={(missionId) => {
            const res = claimTeamMission(progress, missionId);
            if (res.ok) {
              setProgress(res.next);
              triggerRewardEvents({
                xpEarned: res.mission.rewardXp,
                coinsEarned: res.mission.rewardCoins,
                leveledUp: res.leveledUp,
                newLevel: res.newLevel,
                unlockedAchievements: res.unlockedAchievements,
              });
            }
            return res;
          }}
        />
      ) : activeTab === 'profile' ? (
        <ProfileView
          progress={progress}
          rankTitle={rankTitle}
          onEquip={(itemId) => {
            const res = equipItem(progress, itemId);
            if (res.ok) setProgress(res.next);
          }}
          onUnequip={(slot) => setProgress((p) => unequipSlot(p, slot))}
        />
      ) : (
        /* ==================== MAIN RAID DASHBOARD (2-COL DESKTOP) ==================== */
        <div className="raid-dashboard-grid">
          {/* LEFT COLUMN: Hero Stats, Coins, Streak, Daily Progress, Raid Siren, Chronicle */}
          <div className="raid-col-left">
            <section className="panel hero-widget">
              <div className="hero-top">
                <button
                  type="button"
                  className="avatar-ring-btn"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setActiveTab('profile');
                  }}
                  title="Open Hero Profile"
                >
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
                </button>

                <div className="hero-meta">
                  <div className="hero-rank-row">
                    <span className="rank-title">{rankTitle}</span>
                    <div className="hero-badges-right">
                      <button
                        type="button"
                        className="coin-badge-btn"
                        onClick={() => {
                          unlockSound();
                          uiSound();
                          setActiveTab('shop');
                        }}
                        title="Open Coin Shop"
                      >
                        🪙 {progress.coins || 0}
                      </button>
                      <span className="streak-badge">🔥 {progress.streak}D</span>
                    </div>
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

              {/* Compact Companion & Realm Quick Strip */}
              <div className="hero-companion-strip">
                <button
                  type="button"
                  className="companion-pill"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setActiveTab('pets');
                  }}
                >
                  {activePetDef && activePetStage ? (
                    <>
                      <PetIllustration
                        petId={activePetDef.id}
                        stageIndex={activePetStage.stageIndex}
                        accessory={activePetState?.accessory}
                        size={26}
                      />
                      <span>
                        {activePetDef.name} · Lv.{activePetStage.level}
                      </span>
                    </>
                  ) : (
                    <span>🐾 Adopt a Pet</span>
                  )}
                </button>

                <button
                  type="button"
                  className="companion-pill"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setActiveTab('kingdom');
                  }}
                >
                  <span>
                    🏝️ Kingdom ({Object.keys(progress.kingdom?.buildings || {}).length}/6)
                  </span>
                </button>

                <button
                  type="button"
                  className="companion-pill hero-mini-avatar"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setActiveTab('profile');
                  }}
                  title="View Profile & Trophies"
                >
                  <HeroAvatar
                    skin={progress.equipped?.skin}
                    accessory={progress.equipped?.accessory}
                    size={24}
                  />
                  <span>🏆 {unlockedAchCount}</span>
                </button>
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

            {chestReady && (
              <button
                type="button"
                className="daily-chest-cta"
                onClick={() => {
                  unlockSound();
                  uiSound();
                  setShowChest(true);
                }}
              >
                <span className="chest-cta-icon">🎁</span>
                <div>
                  <strong>Daily Reward Chest Ready!</strong>
                  <span>Tap to claim today&apos;s free Gold Coins, XP &amp; loot.</span>
                </div>
                <span className="raid-arrow">OPEN →</span>
              </button>
            )}

            <Alarm silenced={started} />

            <StoryWidget
              progress={progress}
              ready={hydrated}
              level={level}
              difficultyLabel={difficulty.label}
              onSaveStory={(story) => setProgress((p) => saveStory(p, story))}
            />
          </div>

          {/* RIGHT COLUMN: Active Boss Encounters, Chore Progress, Recent Achievements, Rest */}
          <div className="raid-col-right">
            {clearedCount === allChores.length && (
              <div className="conquered-banner" role="status">
                <span style={{ fontSize: 28 }}>🏆</span>
                <div style={{ flex: 1 }}>
                  <strong>MORNING CONQUERED!</strong>
                  <span>All {allChores.length} dawn bosses defeated (+100 🪙 bonus earned).</span>
                </div>
                <button
                  type="button"
                  className="btn-micro"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setShowCard(true);
                  }}
                >
                  🪪 SHARE
                </button>
              </div>
            )}

            <div className="section-head">
              <h2>Active Boss Encounters</h2>
              <div className="section-head-right">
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
                <span>
                  +{Math.round(150 * difficulty.xpMultiplier)} XP · 🪙 20–50
                </span>
                <button
                  type="button"
                  className="btn-micro btn-reset-demo"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setConfirmReset(true);
                  }}
                  title="Reset completed bosses to NOT DONE for demo"
                >
                  ↻ RESET DEMO
                </button>
              </div>
            </div>

            <div className="boss-list">
              {orderedChores.map((c) => {
                const defeated = progress.done.includes(c.id);
                const planStep = activePlan?.selectedIds?.indexOf(c.id);
                const inPlan = planStep !== undefined && planStep >= 0;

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
                          <span className="rank-tag">
                            {(c.difficulty || 'medium').toUpperCase()} · {c.estMinutes}m
                          </span>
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
                              +{Math.round(150 * difficulty.xpMultiplier)} XP · 🪙 {c.coinReward || 20}
                            </span>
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

            {clearedCount === CHORES.length && (
              <button
                type="button"
                className="take-rest-btn"
                onClick={() => {
                  unlockSound();
                  winSound();
                  setShowRest(true);
                }}
              >
                💤 TAKE A REST
              </button>
            )}

            {/* Recent Achievements & Quick Shortcuts */}
            <section className="panel recent-achievements-panel">
              <div className="section-head">
                <h2>
                  {unlockedAchCount > 0 ? 'Recent Achievements' : 'Next Trophies to Unlock'}
                </h2>
                <button
                  type="button"
                  className="btn-micro"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    setActiveTab('profile');
                  }}
                >
                  🏆 VIEW ALL ({unlockedAchCount}/{achievementList.length})
                </button>
              </div>
              <div className="recent-ach-grid">
                {recentAchievements.map((ach) => {
                  const pct = Math.round((ach.current / ach.target) * 100);
                  return (
                    <div key={ach.id} className={`recent-ach-card ${ach.unlocked ? 'unlocked' : ''}`}>
                      <span className="recent-ach-icon">{ach.unlocked ? ach.icon : '🔒'}</span>
                      <div className="recent-ach-meta">
                        <strong>{ach.name}</strong>
                        <span>{ach.unlocked ? `Unlocked · ${ach.rarity}` : `${ach.current}/${ach.target} (${pct}%)`}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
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
      {showChest && (
        <DailyChestModal
          progress={progress}
          onClaim={() => {
            const res = claimDailyChest(progress);
            if (res.ok) {
              setProgress(res.next);
              triggerRewardEvents({
                xpEarned: res.reward.xp,
                coinsEarned: res.reward.coins,
                leveledUp: res.leveledUp,
                newLevel: res.newLevel,
                unlockedAchievements: res.unlockedAchievements,
              });
            }
            return res;
          }}
          onClose={() => setShowChest(false)}
        />
      )}
      {levelUpCelebration && (
        <LevelUpModal
          level={levelUpCelebration}
          rankTitle={RANKS[Math.min(RANKS.length - 1, levelUpCelebration - 1)]}
          onClose={() => setLevelUpCelebration(null)}
        />
      )}
      {showRest && <RestModal onClose={() => setShowRest(false)} />}
      {confirmReset && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm Reset Demo">
          <div className="modal-card reset-confirm-card">
            <div className="modal-head">
              <div>
                <span className="element-pill">DEMO CONTROLS</span>
                <h3>Reset Boss Encounters?</h3>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setConfirmReset(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <p className="view-sub">
              This resets all daily chores &amp; bosses back to <strong>NOT DONE</strong> so you can demonstrate battles again. Your XP, Gold Coins, pets, kingdom, streak, and achievements will NOT be deleted.
            </p>
            <div className="rest-actions">
              <button
                type="button"
                className="btn-micro"
                onClick={() => {
                  unlockSound();
                  uiSound();
                  setConfirmReset(false);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-alarm"
                onClick={() => {
                  unlockSound();
                  uiSound();
                  setProgress((p) => resetDemoChores(p));
                  setShowRest(false);
                  setConfirmReset(false);
                }}
              >
                ↻ Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
