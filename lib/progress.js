import { ALL_BOSSES_COIN_BONUS, CHORES, QUEST_SECONDS, STREAK_MILESTONE_REWARDS, WIN_SCORE } from './chores.js';
import { getAnyActiveChore, getBackgroundChore, computeOperationTiming } from './timeCombo.js';
import { optimizeHouseholdRoutine } from './householdOptimizer.js';
import {
  ACHIEVEMENTS,
  DAILY_REWARD_DAYS,
  DEMO_TEAMS,
  KINGDOM_AREAS,
  KINGDOM_BUILDINGS,
  PET_ACCESSORIES,
  PETS,
  SHOP_ITEMS,
  TEAM_MISSIONS,
} from './gameData.js';

// XP, coins, streak, inventory, pets, kingdom, achievements, and team state are saved locally.
const KEY = 'morning-raid';

export const DEFAULT_INVENTORY = ['skin_dawn', 'theme_obsidian', 'vfx_classic'];
export const DEFAULT_EQUIPPED = {
  skin: 'skin_dawn',
  theme: 'theme_obsidian',
  accessory: null,
  victory: 'vfx_classic',
};

export const day = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toDateString();
};

export const isoDay = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dayNum = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dayNum}`;
};

export const DIFFICULTY_TIERS = [
  { tier: 1, label: 'RECRUIT', hpMultiplier: 1.0, winScore: WIN_SCORE, questSeconds: QUEST_SECONDS, xpMultiplier: 1.0 },
  { tier: 2, label: 'VETERAN', hpMultiplier: 1.1, winScore: 83, questSeconds: 260, xpMultiplier: 1.15 },
  { tier: 3, label: 'HEROIC', hpMultiplier: 1.2, winScore: 86, questSeconds: 225, xpMultiplier: 1.3 },
  { tier: 4, label: 'MYTHIC', hpMultiplier: 1.3, winScore: 89, questSeconds: 195, xpMultiplier: 1.45 },
  { tier: 5, label: 'NIGHTMARE', hpMultiplier: 1.4, winScore: 92, questSeconds: 170, xpMultiplier: 1.6 },
];

export function getDifficultyConfig(tier = 1) {
  const idx = Math.max(0, Math.min(DIFFICULTY_TIERS.length - 1, (tier || 1) - 1));
  return DIFFICULTY_TIERS[idx];
}

export function getLevelInfo(xp = 0) {
  const level = Math.floor(xp / 500) + 1;
  const levelXp = xp % 500;
  const levelPct = (levelXp / 500) * 100;
  return { level, levelXp, levelPct };
}

function emptyProgress() {
  return {
    xp: 0,
    coins: 0,
    totalCoinsEarned: 0,
    streak: 0,
    bestStreak: 0,
    lastWin: '',
    done: [],
    combo: 0,
    equippedGear: ['broom_blade'],
    customChores: [],
    totalChores: 0,
    totalMonsters: 0,
    morningClears: 0,
    perfectDays: 0,
    difficulty: { tier: 1, winStreak: 0, failCount: 0 },
    history: {},
    diary: [],
    story: null,
    plan: null,
    rewardedDays: {},
    claimedStreakMilestones: [],
    inventory: [...DEFAULT_INVENTORY],
    purchaseHistory: [],
    equipped: { ...DEFAULT_EQUIPPED },
    activeBooster: null,
    pets: {},
    petAccessoriesOwned: [],
    activePet: null,
    kingdom: {
      buildings: {},
      unlockedAreas: ['meadow'],
    },
    dailyReward: {
      lastClaimDate: '',
      streakDay: 0,
      totalClaims: 0,
      lastReward: null,
    },
    achievements: {},
    team: null,
    activeOperations: [],
    operationHistory: [],
    acceptedQuickMissions: [],
    completedQuickMissions: [],
    quickMissionsDay: '',
    totalTimeSavedMin: 0,
    timeComboCount: 0,
    rewardedOperationIds: [],
    householdRoutine: null,
  };
}

function persist(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}

function countHistoryClears(history = {}) {
  let count = 0;
  for (const rec of Object.values(history)) {
    if (Array.isArray(rec?.done)) count += rec.done.length;
  }
  return count;
}

export function getMetricValue(p, metric) {
  switch (metric) {
    case 'totalMonsters':
      return p.totalMonsters || 0;
    case 'totalChores':
      return p.totalChores || 0;
    case 'bestStreak':
      return Math.max(p.bestStreak || 0, p.streak || 0);
    case 'totalCoinsEarned':
      return p.totalCoinsEarned || 0;
    case 'perfectDays':
      return p.perfectDays || 0;
    case 'morningClears':
      return p.morningClears || 0;
    case 'petCount':
      return Object.keys(p.pets || {}).length;
    case 'buildingCount':
      return Object.keys(p.kingdom?.buildings || {}).length;
    case 'teamContributed':
      return (p.team?.contributedCoins || 0) > 0 ? 1 : 0;
    default:
      return 0;
  }
}

export function evaluateAchievements(p) {
  const prev = p.achievements || {};
  const nextAch = { ...prev };
  const newlyUnlocked = [];
  const nowIso = isoDay();

  for (const ach of ACHIEVEMENTS) {
    if (nextAch[ach.id]) continue;
    const val = getMetricValue(p, ach.metric);
    if (val >= ach.target) {
      nextAch[ach.id] = { unlockedAt: nowIso };
      newlyUnlocked.push(ach);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { progress: p, unlocked: [] };
  }
  return {
    progress: { ...p, achievements: nextAch },
    unlocked: newlyUnlocked,
  };
}

export function getAchievementProgress(p) {
  const unlockedMap = p.achievements || {};
  return ACHIEVEMENTS.map((ach) => {
    const current = Math.min(ach.target, getMetricValue(p, ach.metric));
    const unlocked = Boolean(unlockedMap[ach.id]);
    return {
      ...ach,
      current,
      unlocked,
      unlockedAt: unlockedMap[ach.id]?.unlockedAt || null,
    };
  });
}

export function load() {
  const empty = emptyProgress();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY)) || {};
    const history = raw.history || {};
    const inferredClears = countHistoryClears(history);

    const p = {
      ...empty,
      ...raw,
      coins: typeof raw.coins === 'number' ? raw.coins : 0,
      totalCoinsEarned: typeof raw.totalCoinsEarned === 'number' ? raw.totalCoinsEarned : 0,
      totalChores: typeof raw.totalChores === 'number' ? raw.totalChores : inferredClears,
      totalMonsters: typeof raw.totalMonsters === 'number' ? raw.totalMonsters : inferredClears,
      bestStreak: Math.max(raw.bestStreak || 0, raw.streak || 0),
      difficulty: { ...empty.difficulty, ...(raw.difficulty || {}) },
      history,
      diary: Array.isArray(raw.diary) ? raw.diary : [],
      equippedGear: Array.isArray(raw.equippedGear) ? raw.equippedGear : ['broom_blade'],
      customChores: Array.isArray(raw.customChores) ? raw.customChores : [],
      rewardedDays: raw.rewardedDays || {},
      claimedStreakMilestones: Array.isArray(raw.claimedStreakMilestones)
        ? raw.claimedStreakMilestones
        : [],
      inventory: Array.isArray(raw.inventory)
        ? [...new Set([...DEFAULT_INVENTORY, ...raw.inventory])]
        : [...DEFAULT_INVENTORY],
      purchaseHistory: Array.isArray(raw.purchaseHistory) ? raw.purchaseHistory : [],
      equipped: { ...DEFAULT_EQUIPPED, ...(raw.equipped || {}) },
      pets: raw.pets || {},
      petAccessoriesOwned: Array.isArray(raw.petAccessoriesOwned) ? raw.petAccessoriesOwned : [],
      activePet: raw.activePet || null,
      kingdom: {
        buildings: raw.kingdom?.buildings || {},
        unlockedAreas: Array.isArray(raw.kingdom?.unlockedAreas)
          ? raw.kingdom.unlockedAreas
          : ['meadow'],
      },
      dailyReward: { ...empty.dailyReward, ...(raw.dailyReward || {}) },
      achievements: raw.achievements || {},
      team: raw.team || null,
      activeOperations: Array.isArray(raw.activeOperations) ? raw.activeOperations : [],
      operationHistory: Array.isArray(raw.operationHistory) ? raw.operationHistory : [],
      acceptedQuickMissions: Array.isArray(raw.acceptedQuickMissions) ? raw.acceptedQuickMissions : [],
      completedQuickMissions: Array.isArray(raw.completedQuickMissions) ? raw.completedQuickMissions : [],
      quickMissionsDay: raw.quickMissionsDay || '',
      totalTimeSavedMin: typeof raw.totalTimeSavedMin === 'number' ? raw.totalTimeSavedMin : 0,
      timeComboCount: typeof raw.timeComboCount === 'number' ? raw.timeComboCount : 0,
      rewardedOperationIds: Array.isArray(raw.rewardedOperationIds) ? raw.rewardedOperationIds : [],
      householdRoutine: raw.householdRoutine || null,
    };

    const todayIsoStr = isoDay();
    if (p.quickMissionsDay !== todayIsoStr) {
      p.acceptedQuickMissions = [];
      p.completedQuickMissions = [];
      p.quickMissionsDay = todayIsoStr;
    }

    if (p.lastWin !== day()) {
      p.done = [];
      p.combo = 0;
    }
    if (p.lastWin !== day() && p.lastWin !== day(-1)) {
      p.streak = 0;
      p.claimedStreakMilestones = [];
    }

    const evaluated = evaluateAchievements(p);
    return evaluated.progress;
  } catch {
    return empty;
  }
}

export function recordFail(p) {
  const prevDiff = p.difficulty || { tier: 1, winStreak: 0, failCount: 0 };
  const nextFail = prevDiff.failCount + 1;
  const shouldEase = nextFail >= 2 && prevDiff.tier > 1;
  const next = {
    ...p,
    difficulty: {
      tier: shouldEase ? prevDiff.tier - 1 : prevDiff.tier,
      winStreak: 0,
      failCount: shouldEase ? 0 : nextFail,
    },
  };
  return persist(next);
}

export function getPetStage(petDef, petState) {
  if (!petDef || !petState) return { level: 1, stageIndex: 0, stageName: petDef?.evolutions?.[0] || 'Baby', xpIntoLevel: 0, xpNeeded: 120 };
  const xpPer = petDef.xpPerLevel || 120;
  const totalXp = petState.xp || 0;
  const level = Math.floor(totalXp / xpPer) + 1;
  const xpIntoLevel = totalXp % xpPer;
  const stageIndex = level >= 6 ? 2 : level >= 3 ? 1 : 0;
  return {
    level,
    stageIndex,
    stageName: petDef.evolutions?.[stageIndex] || petDef.name,
    xpIntoLevel,
    xpNeeded: xpPer,
  };
}

export function applyWin(p, choreId, baseXp, meta = {}) {
  const todayStr = day();
  const todayIso = isoDay();
  const prevHistory = p.history || {};
  const dayRec = prevHistory[todayIso] || { done: [], choreTimes: {}, bestTime: null, xp: 0 };
  const prevRewardRec = p.rewardedDays?.[todayIso] || { chores: [], allBosses: false };

  const alreadyClearedToday =
    (p.lastWin === todayStr && p.done.includes(choreId)) ||
    prevRewardRec.chores.includes(choreId);

  // Prevent duplicate XP/coin farming on refresh or revisited chores
  if (alreadyClearedToday) {
    return {
      progress: p,
      events: {
        duplicateBlocked: true,
        xpEarned: 0,
        boosterBonusXp: 0,
        coinsEarned: 0,
        choreCoins: 0,
        allBossesBonus: 0,
        streakMilestoneBonus: 0,
        leveledUp: false,
        newLevel: getLevelInfo(p.xp).level,
        unlockedAchievements: [],
        petXpEarned: 0,
        petLeveledUp: false,
      },
    };
  }

  const allChores = [...CHORES, ...(p.customChores || [])];
  const chore = allChores.find((c) => c.id === choreId);
  const prevLevel = getLevelInfo(p.xp).level;

  // Apply temporary XP booster (XP ONLY — never affects score or coins)
  let xpEarned = baseXp;
  let boosterBonusXp = 0;
  let nextBooster = p.activeBooster || null;
  if (nextBooster && nextBooster.remaining > 0) {
    const boosted = Math.round(baseXp * nextBooster.multiplier);
    boosterBonusXp = Math.max(0, boosted - baseXp);
    xpEarned = boosted;
    const rem = nextBooster.remaining - 1;
    nextBooster = rem > 0 ? { ...nextBooster, remaining: rem } : null;
  }

  const choreCoins = chore?.coinReward || 20;
  const nextDoneToday = [...new Set([...(p.lastWin === todayStr ? p.done : []), choreId])];
  const nextStreak = p.lastWin === todayStr ? p.streak : p.lastWin === day(-1) ? p.streak + 1 : 1;
  const nextBestStreak = Math.max(p.bestStreak || 0, nextStreak);

  // Check All-Bosses daily bonus
  let allBossesBonus = 0;
  let nextAllBossesFlag = Boolean(prevRewardRec.allBosses);
  let perfectDaysInc = 0;
  if (nextDoneToday.length >= CHORES.length && !nextAllBossesFlag) {
    allBossesBonus = ALL_BOSSES_COIN_BONUS;
    nextAllBossesFlag = true;
    perfectDaysInc = 1;
  }

  // Check Streak Milestone bonus
  let streakMilestoneBonus = 0;
  let nextClaimedMilestones = [...(p.claimedStreakMilestones || [])];
  for (const [mStr, bonus] of Object.entries(STREAK_MILESTONE_REWARDS)) {
    const m = Number(mStr);
    if (nextStreak >= m && !nextClaimedMilestones.includes(m)) {
      streakMilestoneBonus += bonus;
      nextClaimedMilestones.push(m);
    }
  }

  const coinsEarned = choreCoins + allBossesBonus + streakMilestoneBonus;

  const durationSec = typeof meta.durationSec === 'number' && meta.durationSec > 0 ? meta.durationSec : null;
  const nextTimes = { ...(dayRec.choreTimes || {}) };
  if (durationSec !== null) {
    nextTimes[choreId] = nextTimes[choreId] ? Math.min(nextTimes[choreId], durationSec) : durationSec;
  }
  const timeValues = Object.values(nextTimes);
  const nextBest = timeValues.length ? Math.min(...timeValues) : dayRec.bestTime;

  const prevDiff = p.difficulty || { tier: 1, winStreak: 0, failCount: 0 };
  const fastClear = durationSec !== null && durationSec <= 120;
  const highScore = (meta.score || 90) >= 90;
  const nextWinStreak = prevDiff.winStreak + (fastClear || highScore ? 1 : 0);
  const canPromote = nextWinStreak >= 3 && prevDiff.tier < DIFFICULTY_TIERS.length;

  const nextDiary = meta.diaryEntry
    ? [
        {
          id: `${Date.now()}-${choreId}`,
          choreId,
          monster: chore?.monster || choreId,
          element: chore?.element || 'BOSS',
          accent: chore?.accent || '#ff7a45',
          image: chore?.image || null,
          icon: chore?.icon || '👾',
          date: todayIso,
          durationSec,
          damage: meta.damage || 90,
          entry: meta.diaryEntry,
          simulated: Boolean(meta.simulated),
        },
        ...(p.diary || []),
      ].slice(0, 30)
    : p.diary || [];

  // Pet XP gain for active companion
  let nextPets = { ...(p.pets || {}) };
  let petXpEarned = 0;
  let petLeveledUp = false;
  if (p.activePet && nextPets[p.activePet]) {
    const petDef = PETS.find((pt) => pt.id === p.activePet);
    const oldPet = nextPets[p.activePet];
    const oldStage = getPetStage(petDef, oldPet);
    petXpEarned = 40 + (chore?.difficulty === 'hard' ? 20 : chore?.difficulty === 'medium' ? 10 : 0);
    const updatedPet = {
      ...oldPet,
      xp: (oldPet.xp || 0) + petXpEarned,
      happiness: Math.min(100, (oldPet.happiness || 70) + 10),
    };
    const newStage = getPetStage(petDef, updatedPet);
    petLeveledUp = newStage.level > oldStage.level;
    nextPets[p.activePet] = updatedPet;
  }

  // Morning check (< 12:00 local time)
  const isMorning = new Date().getHours() < 12;

  // Team mission sync (local team)
  let nextTeam = p.team ? { ...p.team } : null;
  if (nextTeam) {
    nextTeam.playerChores = (nextTeam.playerChores || 0) + 1;
    nextTeam.playerMonsters = (nextTeam.playerMonsters || 0) + 1;
    if (nextTeam.lastTeamDay !== todayIso) {
      nextTeam.lastTeamDay = todayIso;
      nextTeam.teamStreak = (nextTeam.teamStreak || 0) + 1;
    }
  }

  // Time Combo link: if any background operation is currently RUNNING, record this active chore in its waiting window!
  let timeComboAssistXp = 0;
  const nextActiveOps = (p.activeOperations || []).map((op) => {
    if (op.status !== 'RUNNING') return op;
    const alreadyInCombo = (op.comboActiveIds || []).some((c) => c.choreId === choreId);
    if (alreadyInCombo) return op;
    timeComboAssistXp = 20;
    return {
      ...op,
      comboActiveIds: [
        ...(op.comboActiveIds || []),
        {
          choreId,
          name: chore?.name || choreId,
          estMinutes: chore?.estMinutes || 4,
          completedAt: Date.now(),
        },
      ],
    };
  });
  xpEarned += timeComboAssistXp;

  // Also sync any linked task in today's Smart Household Routine (no double reward)
  let nextHousehold = p.householdRoutine || null;
  if (nextHousehold && nextHousehold.date === todayIso && Array.isArray(nextHousehold.schedule?.items)) {
    const hasLinked = nextHousehold.schedule.items.some(
      (it) => it.linkedChoreId === choreId && it.status !== 'Completed'
    );
    if (hasLinked) {
      const nowOffset = Math.max(
        0,
        Math.round((Date.now() - (nextHousehold.startEpochMs || Date.now())) / 60_000)
      );
      const updatedTasks = nextHousehold.schedule.items.map((it) =>
        it.linkedChoreId === choreId && it.status !== 'Completed'
          ? {
              ...it,
              status: 'Completed',
              actualEndMin: Math.max(it.startMin + 1, nowOffset),
              completedAt: Date.now(),
              rewarded: true,
            }
          : it
      );
      const recalc = optimizeHouseholdRoutine({
        tasks: updatedTasks,
        members: nextHousehold.members,
        windowMinutes: nextHousehold.windowMinutes,
        startEpochMs: nextHousehold.startEpochMs,
        currentOffsetMin: nowOffset,
      });
      nextHousehold = {
        ...nextHousehold,
        schedule: recalc,
        lastRescheduledAt: Date.now(),
      };
    }
  }

  const draft = {
    ...p,
    xp: p.xp + xpEarned,
    coins: (p.coins || 0) + coinsEarned,
    totalCoinsEarned: (p.totalCoinsEarned || 0) + coinsEarned,
    streak: nextStreak,
    bestStreak: nextBestStreak,
    lastWin: todayStr,
    done: [...new Set([...(p.lastWin === todayStr ? p.done : []), choreId])],
    combo: (p.lastWin === todayStr ? p.combo || 0 : 0) + 1,
    totalChores: (p.totalChores || 0) + 1,
    totalMonsters: (p.totalMonsters || 0) + 1,
    morningClears: (p.morningClears || 0) + (isMorning ? 1 : 0),
    perfectDays: (p.perfectDays || 0) + perfectDaysInc,
    claimedStreakMilestones: nextClaimedMilestones,
    activeBooster: nextBooster,
    pets: nextPets,
    team: nextTeam,
    activeOperations: nextActiveOps,
    householdRoutine: nextHousehold,
    rewardedDays: {
      ...(p.rewardedDays || {}),
      [todayIso]: {
        chores: [...new Set([...(prevRewardRec.chores || []), choreId])],
        allBosses: nextAllBossesFlag,
      },
    },
    difficulty: {
      tier: canPromote ? prevDiff.tier + 1 : prevDiff.tier,
      winStreak: canPromote ? 0 : nextWinStreak,
      failCount: 0,
    },
    history: {
      ...prevHistory,
      [todayIso]: {
        done: [...new Set([...(dayRec.done || []), choreId])],
        choreTimes: nextTimes,
        bestTime: nextBest,
        xp: (dayRec.xp || 0) + xpEarned,
      },
    },
    diary: nextDiary,
  };

  const { progress: finalProgress, unlocked } = evaluateAchievements(draft);
  const newLevel = getLevelInfo(finalProgress.xp).level;

  return {
    progress: persist(finalProgress),
    events: {
      duplicateBlocked: false,
      xpEarned,
      boosterBonusXp,
      timeComboAssistXp,
      coinsEarned,
      choreCoins,
      allBossesBonus,
      streakMilestoneBonus,
      leveledUp: newLevel > prevLevel,
      newLevel,
      unlockedAchievements: unlocked,
      petXpEarned,
      petLeveledUp,
    },
  };
}

export function addWin(p, choreId, xp, meta = {}) {
  return applyWin(p, choreId, xp, meta).progress;
}

export function saveStory(p, story) {
  return persist({ ...p, story });
}

export function savePlan(p, plan) {
  return persist({ ...p, plan });
}

export function toggleGear(p, gearId) {
  const current = p.equippedGear || [];
  let nextGear;
  if (current.includes(gearId)) {
    nextGear = current.filter((id) => id !== gearId);
  } else {
    nextGear = [...current.slice(-1), gearId]; // max 2 equipped relics
  }
  return persist({ ...p, equippedGear: nextGear });
}

export function addCustomChore(p, chore) {
  const nextCustom = [...(p.customChores || []), chore];
  return persist({ ...p, customChores: nextCustom });
}

export function removeCustomChore(p, choreId) {
  const nextCustom = (p.customChores || []).filter((c) => c.id !== choreId);
  return persist({ ...p, customChores: nextCustom });
}

// ==================== SHOP & INVENTORY ====================
export function purchaseItem(p, itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.' };

  if (!item.consumable && (p.inventory || []).includes(item.id)) {
    return { ok: false, error: 'You already own this item.' };
  }
  if (item.category === 'pet' && p.pets?.[item.petId]) {
    return { ok: false, error: 'This companion is already in your collection.' };
  }
  if ((p.coins || 0) < item.price) {
    return { ok: false, error: 'Insufficient Gold Coins!' };
  }

  let next = {
    ...p,
    coins: p.coins - item.price,
    purchaseHistory: [
      {
        id: `${Date.now()}-${item.id}`,
        itemId: item.id,
        name: item.name,
        price: item.price,
        date: isoDay(),
      },
      ...(p.purchaseHistory || []),
    ].slice(0, 50),
  };

  if (item.category === 'booster') {
    next.activeBooster = {
      id: item.id,
      name: item.name,
      multiplier: item.multiplier,
      remaining: item.charges,
    };
  } else if (item.category === 'pet') {
    next.inventory = [...new Set([...(next.inventory || []), item.id])];
    next.pets = {
      ...(next.pets || {}),
      [item.petId]: {
        xp: 0,
        level: 1,
        happiness: 85,
        unlockedAt: isoDay(),
        accessory: null,
      },
    };
    if (!next.activePet) next.activePet = item.petId;
  } else {
    next.inventory = [...new Set([...(next.inventory || []), item.id])];
    if (['skin', 'theme', 'accessory', 'victory'].includes(item.category)) {
      next.equipped = { ...next.equipped, [item.category]: item.id };
    }
  }

  const evaluated = evaluateAchievements(next);
  return {
    ok: true,
    next: persist(evaluated.progress),
    purchasedItem: item,
    unlockedAchievements: evaluated.unlocked,
  };
}

export function equipItem(p, itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, next: p };
  if (!(p.inventory || []).includes(itemId)) return { ok: false, next: p };

  if (item.category === 'pet') {
    const next = { ...p, activePet: item.petId };
    return { ok: true, next: persist(next) };
  }

  if (['skin', 'theme', 'accessory', 'victory'].includes(item.category)) {
    const next = {
      ...p,
      equipped: { ...p.equipped, [item.category]: item.id },
    };
    return { ok: true, next: persist(next) };
  }
  return { ok: false, next: p };
}

export function unequipSlot(p, slot) {
  if (slot === 'pet') {
    return persist({ ...p, activePet: null });
  }
  const fallback =
    slot === 'skin'
      ? 'skin_dawn'
      : slot === 'theme'
        ? 'theme_obsidian'
        : slot === 'victory'
          ? 'vfx_classic'
          : null;
  return persist({
    ...p,
    equipped: { ...(p.equipped || DEFAULT_EQUIPPED), [slot]: fallback },
  });
}

// ==================== PETS ====================
export function unlockPet(p, petId) {
  return purchaseItem(p, `pet_${petId}`);
}

export function selectActivePet(p, petId) {
  if (petId && !p.pets?.[petId]) return p;
  return persist({ ...p, activePet: petId || null });
}

export function interactWithPet(p, petId) {
  const existing = p.pets?.[petId];
  if (!existing) return p;
  const next = {
    ...p,
    pets: {
      ...p.pets,
      [petId]: {
        ...existing,
        happiness: Math.min(100, (existing.happiness || 70) + 8),
        xp: (existing.xp || 0) + 5,
      },
    },
  };
  return persist(next);
}

export function equipPetAccessory(p, petId, accessoryId) {
  const existing = p.pets?.[petId];
  if (!existing) return p;
  const next = {
    ...p,
    pets: {
      ...p.pets,
      [petId]: {
        ...existing,
        accessory: existing.accessory === accessoryId ? null : accessoryId,
      },
    },
  };
  return persist(next);
}

// ==================== KINGDOM BUILDER ====================
export function getBuildingActionCost(building, currentLevel = 0) {
  if (!building) return null;
  if (currentLevel <= 0) return building.basePrice;
  if (currentLevel >= building.maxLevel) return null;
  return building.upgradePrices[currentLevel - 1] ?? null;
}

export function buildOrUpgradeKingdom(p, buildingId) {
  const b = KINGDOM_BUILDINGS.find((item) => item.id === buildingId);
  if (!b) return { ok: false, error: 'Building not found.' };

  const currentBuildings = p.kingdom?.buildings || {};
  const existing = currentBuildings[buildingId];
  const currentLevel = existing?.level || 0;

  const builtCount = Object.keys(currentBuildings).length;
  const area = KINGDOM_AREAS.find((a) => a.id === b.area);
  if (currentLevel === 0 && area && builtCount < area.unlockBuildings) {
    return {
      ok: false,
      error: `Unlock ${area.name} first by building ${area.unlockBuildings} structures.`,
    };
  }

  const cost = getBuildingActionCost(b, currentLevel);
  if (cost === null) return { ok: false, error: 'Already at max level!' };
  if ((p.coins || 0) < cost) return { ok: false, error: 'Not enough Gold Coins!' };

  const newLevel = currentLevel + 1;
  const nextBuildings = {
    ...currentBuildings,
    [buildingId]: {
      level: newLevel,
      builtAt: existing?.builtAt || isoDay(),
    },
  };

  const nextBuiltCount = Object.keys(nextBuildings).length;
  const nextAreas = KINGDOM_AREAS.filter((a) => nextBuiltCount >= a.unlockBuildings).map((a) => a.id);

  const draft = {
    ...p,
    coins: p.coins - cost,
    kingdom: {
      buildings: nextBuildings,
      unlockedAreas: nextAreas,
    },
  };

  const evaluated = evaluateAchievements(draft);
  return {
    ok: true,
    next: persist(evaluated.progress),
    newLevel,
    building: b,
    unlockedAreas: nextAreas,
    unlockedAchievements: evaluated.unlocked,
  };
}

// ==================== DAILY REWARD CHEST ====================
export function canClaimDailyChest(p) {
  const todayIso = isoDay();
  return p.dailyReward?.lastClaimDate !== todayIso;
}

export function claimDailyChest(p) {
  const todayIso = isoDay();
  if (p.dailyReward?.lastClaimDate === todayIso) {
    return { ok: false, error: 'Already claimed today! Come back tomorrow.' };
  }

  const yesterdayIso = isoDay(-1);
  const prevStreakDay = p.dailyReward?.lastClaimDate === yesterdayIso ? p.dailyReward.streakDay : 0;
  const nextStreakDay = (prevStreakDay % 7) + 1;
  const dayConfig = DAILY_REWARD_DAYS[nextStreakDay - 1] || DAILY_REWARD_DAYS[0];

  let nextInventory = [...(p.inventory || [])];
  let nextPetAcc = [...(p.petAccessoriesOwned || [])];
  let bonusItem = null;

  if (dayConfig.bonusType === 'petAccessory' || dayConfig.bonusType === 'grand') {
    const unownedAcc = PET_ACCESSORIES.filter((a) => !nextPetAcc.includes(a.id));
    if (unownedAcc.length > 0) {
      const pick = unownedAcc[nextStreakDay % unownedAcc.length];
      nextPetAcc.push(pick.id);
      bonusItem = { kind: 'petAccessory', ...pick };
    }
  }

  if (!bonusItem && (dayConfig.bonusType === 'cosmetic' || dayConfig.bonusType === 'grand')) {
    const eligible = SHOP_ITEMS.filter(
      (i) =>
        ['accessory', 'theme', 'victory', 'skin'].includes(i.category) &&
        !i.isDefault &&
        !nextInventory.includes(i.id)
    );
    if (eligible.length > 0) {
      const pick = eligible[(p.dailyReward?.totalClaims || 0) % eligible.length];
      nextInventory.push(pick.id);
      bonusItem = { kind: 'cosmetic', id: pick.id, name: pick.name, icon: pick.icon };
    }
  }

  const prevLevel = getLevelInfo(p.xp).level;
  const reward = {
    day: nextStreakDay,
    label: dayConfig.label,
    coins: dayConfig.coins,
    xp: dayConfig.xp,
    bonusItem,
    date: todayIso,
  };

  const draft = {
    ...p,
    xp: p.xp + dayConfig.xp,
    coins: (p.coins || 0) + dayConfig.coins,
    totalCoinsEarned: (p.totalCoinsEarned || 0) + dayConfig.coins,
    inventory: nextInventory,
    petAccessoriesOwned: nextPetAcc,
    dailyReward: {
      lastClaimDate: todayIso,
      streakDay: nextStreakDay,
      totalClaims: (p.dailyReward?.totalClaims || 0) + 1,
      lastReward: reward,
    },
  };

  const evaluated = evaluateAchievements(draft);
  const newLevel = getLevelInfo(evaluated.progress.xp).level;

  return {
    ok: true,
    next: persist(evaluated.progress),
    reward,
    leveledUp: newLevel > prevLevel,
    newLevel,
    unlockedAchievements: evaluated.unlocked,
  };
}

// ==================== TEAM TREASURY (LOCAL DEMO CO-OP) ====================
export function joinDemoTeam(p, teamId) {
  const tpl = DEMO_TEAMS.find((t) => t.id === teamId);
  if (!tpl) return p;
  const next = {
    ...p,
    team: {
      id: tpl.id,
      name: tpl.name,
      emblem: tpl.emblem,
      motto: tpl.motto,
      isCustom: false,
      treasury: tpl.seedTreasury,
      contributedCoins: 0,
      seedChores: tpl.seedChores,
      seedMonsters: tpl.seedMonsters,
      seedStreak: tpl.seedStreak,
      playerChores: 0,
      playerMonsters: 0,
      teamStreak: tpl.seedStreak,
      lastTeamDay: '',
      claimedMissions: [],
      members: tpl.members,
    },
  };
  return persist(next);
}

export function createCustomTeam(p, name, emblem = '🛡️') {
  const cleanName = String(name || '').trim().slice(0, 26);
  if (!cleanName) return p;
  const next = {
    ...p,
    team: {
      id: `custom-${Date.now()}`,
      name: cleanName,
      emblem,
      motto: 'Local guild forged to conquer morning chaos.',
      isCustom: true,
      treasury: 0,
      contributedCoins: 0,
      seedChores: 0,
      seedMonsters: 0,
      seedStreak: 0,
      playerChores: 0,
      playerMonsters: 0,
      teamStreak: p.streak || 0,
      lastTeamDay: p.lastWin === day() ? isoDay() : '',
      claimedMissions: [],
      members: [
        { name: 'Alden (Local Bot)', role: 'Quartermaster', level: 2, avatar: '⚒️' },
      ],
    },
  };
  return persist(next);
}

export function leaveTeam(p) {
  return persist({ ...p, team: null });
}

export function contributeToTeam(p, amount) {
  const coinsToSend = Math.max(0, Math.floor(Number(amount) || 0));
  if (!p.team || coinsToSend <= 0 || (p.coins || 0) < coinsToSend) {
    return { ok: false, error: 'Insufficient Gold Coins or no active team.' };
  }
  const draft = {
    ...p,
    coins: p.coins - coinsToSend,
    team: {
      ...p.team,
      treasury: (p.team.treasury || 0) + coinsToSend,
      contributedCoins: (p.team.contributedCoins || 0) + coinsToSend,
    },
  };
  const evaluated = evaluateAchievements(draft);
  return {
    ok: true,
    next: persist(evaluated.progress),
    unlockedAchievements: evaluated.unlocked,
  };
}

export function getTeamMissionStatus(team) {
  if (!team) return [];
  const totalChores = (team.seedChores || 0) + (team.playerChores || 0);
  const totalMonsters = (team.seedMonsters || 0) + (team.playerMonsters || 0);
  const totalStreak = Math.max(team.seedStreak || 0, team.teamStreak || 0);

  return TEAM_MISSIONS.map((m) => {
    const current =
      m.metric === 'chores'
        ? totalChores
        : m.metric === 'monsters'
          ? totalMonsters
          : totalStreak;
    const claimed = (team.claimedMissions || []).includes(m.id);
    return {
      ...m,
      current: Math.min(m.target, current),
      completed: current >= m.target,
      claimed,
    };
  });
}

export function claimTeamMission(p, missionId) {
  if (!p.team) return { ok: false, error: 'Join a team first.' };
  const statuses = getTeamMissionStatus(p.team);
  const mission = statuses.find((m) => m.id === missionId);
  if (!mission || !mission.completed || mission.claimed) {
    return { ok: false, error: 'Mission not ready or already claimed.' };
  }

  const prevLevel = getLevelInfo(p.xp).level;
  const draft = {
    ...p,
    xp: p.xp + mission.rewardXp,
    coins: (p.coins || 0) + mission.rewardCoins,
    totalCoinsEarned: (p.totalCoinsEarned || 0) + mission.rewardCoins,
    team: {
      ...p.team,
      claimedMissions: [...(p.team.claimedMissions || []), mission.id],
    },
  };
  const evaluated = evaluateAchievements(draft);
  const newLevel = getLevelInfo(evaluated.progress.xp).level;

  return {
    ok: true,
    next: persist(evaluated.progress),
    mission,
    leveledUp: newLevel > prevLevel,
    newLevel,
    unlockedAchievements: evaluated.unlocked,
  };
}

export function getWeeklyStats(p) {
  const days = [];
  const skipCounts = {};
  CHORES.forEach((c) => {
    skipCounts[c.id] = 0;
  });

  let bestTime = null;
  let bestChoreId = null;
  let totalWins = 0;
  let totalXp = 0;

  for (let offset = -6; offset <= 0; offset += 1) {
    const key = isoDay(offset);
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
    const rec = p.history?.[key];
    const doneIds = rec?.done || [];

    totalWins += doneIds.length;
    totalXp += rec?.xp || 0;

    if (rec?.choreTimes) {
      for (const [cid, sec] of Object.entries(rec.choreTimes)) {
        if (typeof sec === 'number' && (bestTime === null || sec < bestTime)) {
          bestTime = sec;
          bestChoreId = cid;
        }
      }
    }

    if (offset < 0 || doneIds.length > 0) {
      CHORES.forEach((c) => {
        if (!doneIds.includes(c.id)) skipCounts[c.id] += 1;
      });
    }

    days.push({
      date: key,
      label,
      count: doneIds.length,
      xp: rec?.xp || 0,
      isToday: offset === 0,
    });
  }

  const skippedChores = CHORES.map((c) => ({
    ...c,
    skippedCount: skipCounts[c.id] || 0,
  })).sort((a, b) => b.skippedCount - a.skippedCount);

  const allChores = [...CHORES, ...(p.customChores || [])];
  const bestChore = allChores.find((c) => c.id === bestChoreId) || null;

  return {
    days,
    bestTime,
    bestChore,
    totalWins,
    totalXp,
    skippedChores,
    possibleWins: CHORES.length * 7,
  };
}


// ==================== TIME COMBO (PARALLEL OPERATIONS) ====================
export function startBackgroundOperation(p, choreId, customMinutes = null, nowMs = Date.now()) {
  const def = getBackgroundChore(choreId);
  if (!def) return { ok: false, error: 'Background operation not found.' };

  const activeOps = p.activeOperations || [];
  const conflict = activeOps.find(
    (op) =>
      (op.status === 'RUNNING' || op.status === 'PAUSED') &&
      (op.choreId === choreId || op.equipment === def.equipment)
  );
  if (conflict) {
    return {
      ok: false,
      error: `${conflict.name} is already active on ${conflict.equipment}.`,
    };
  }

  // Dependency check: if dryer depends on laundry_wash while laundry_wash is still running
  if (def.dependsOn) {
    const depRunning = activeOps.find(
      (op) => op.choreId === def.dependsOn && (op.status === 'RUNNING' || op.status === 'PAUSED')
    );
    if (depRunning) {
      return {
        ok: false,
        error: `Wait for ${depRunning.name} to finish before starting ${def.name}.`,
      };
    }
  }

  const durationMin = Math.max(
    1,
    Math.min(def.maxMinutes || 120, Number(customMinutes) || def.estMinutes)
  );
  const durationSec = Math.round(durationMin * 60);
  const instanceId = `op-${choreId}-${nowMs}-${Math.random().toString(36).slice(2, 6)}`;
  const startXp = 10;
  const prevLevel = getLevelInfo(p.xp).level;

  const operation = {
    instanceId,
    choreId: def.id,
    name: def.name,
    icon: def.icon,
    monster: def.monster,
    accent: def.accent,
    location: def.location,
    equipment: def.equipment,
    supervisionRequired: Boolean(def.supervisionRequired),
    safetyRequirements: def.safetyRequirements,
    allowedLocationsDuringWait: def.allowedLocationsDuringWait || null,
    startAction: def.startAction,
    completionAction: def.completionAction,
    durationMin,
    durationSec,
    startedAt: nowMs,
    expectedFinishAt: nowMs + durationSec * 1000,
    pausedAt: null,
    accumulatedPauseMs: 0,
    status: 'RUNNING',
    checkpoints: (def.checkpoints || []).map((cp) => ({
      ...cp,
      triggered: false,
      completed: false,
    })),
    finishNotified: false,
    comboActiveIds: [],
    rewardedStart: true,
    rewardedComplete: false,
  };

  const draft = {
    ...p,
    xp: p.xp + startXp,
    activeOperations: [...activeOps, operation],
  };

  const evaluated = evaluateAchievements(draft);
  const newLevel = getLevelInfo(evaluated.progress.xp).level;

  return {
    ok: true,
    next: persist(evaluated.progress),
    operation,
    xpEarned: startXp,
    leveledUp: newLevel > prevLevel,
    newLevel,
    unlockedAchievements: evaluated.unlocked,
  };
}

export function pauseBackgroundOperation(p, instanceId, nowMs = Date.now()) {
  const nextOps = (p.activeOperations || []).map((op) => {
    if (op.instanceId !== instanceId || op.status !== 'RUNNING') return op;
    return {
      ...op,
      status: 'PAUSED',
      pausedAt: nowMs,
    };
  });
  return persist({ ...p, activeOperations: nextOps });
}

export function resumeBackgroundOperation(p, instanceId, nowMs = Date.now()) {
  const nextOps = (p.activeOperations || []).map((op) => {
    if (op.instanceId !== instanceId || op.status !== 'PAUSED' || !op.pausedAt) return op;
    const pauseDelta = Math.max(0, nowMs - op.pausedAt);
    return {
      ...op,
      status: 'RUNNING',
      pausedAt: null,
      accumulatedPauseMs: (op.accumulatedPauseMs || 0) + pauseDelta,
      expectedFinishAt: op.expectedFinishAt + pauseDelta,
    };
  });
  return persist({ ...p, activeOperations: nextOps });
}

export function cancelBackgroundOperation(p, instanceId) {
  const nextOps = (p.activeOperations || []).filter((op) => op.instanceId !== instanceId);
  return persist({ ...p, activeOperations: nextOps });
}

export function markOperationAlerts(p, updates = []) {
  if (!updates.length) return p;
  const map = new Map(updates.map((u) => [u.instanceId, u]));
  const nextOps = (p.activeOperations || []).map((op) => {
    const upd = map.get(op.instanceId);
    if (!upd) return op;
    return {
      ...op,
      finishNotified: upd.finishNotified !== undefined ? upd.finishNotified : op.finishNotified,
      checkpoints: (op.checkpoints || []).map((cp) =>
        upd.triggeredCheckpointIds?.includes(cp.id) ? { ...cp, triggered: true } : cp
      ),
    };
  });
  return persist({ ...p, activeOperations: nextOps });
}

export function completeCheckpoint(p, instanceId, checkpointId) {
  const nextOps = (p.activeOperations || []).map((op) => {
    if (op.instanceId !== instanceId) return op;
    return {
      ...op,
      checkpoints: (op.checkpoints || []).map((cp) =>
        cp.id === checkpointId ? { ...cp, triggered: true, completed: true } : cp
      ),
    };
  });
  return persist({ ...p, activeOperations: nextOps });
}

export function acceptQuickMission(p, quickId) {
  const todayIso = isoDay();
  const baseAccepted = p.quickMissionsDay === todayIso ? p.acceptedQuickMissions || [] : [];
  const nextAccepted = [...new Set([...baseAccepted, quickId])];
  return persist({
    ...p,
    quickMissionsDay: todayIso,
    acceptedQuickMissions: nextAccepted,
  });
}

export function completeQuickMission(p, quickId, nowMs = Date.now()) {
  const todayIso = isoDay();
  const def = getAnyActiveChore(quickId);
  if (!def) return { ok: false, error: 'Mission not found.' };

  const completedToday = p.quickMissionsDay === todayIso ? p.completedQuickMissions || [] : [];
  if (completedToday.includes(quickId)) {
    return { ok: false, error: 'Already completed today!' };
  }

  const prevLevel = getLevelInfo(p.xp).level;
  const baseXp = def.xpReward || 20;
  const coinGain = def.coinReward || 15;

  // Record in any RUNNING background operation's combo list!
  let attachedToCombo = false;
  const nextOps = (p.activeOperations || []).map((op) => {
    if (op.status !== 'RUNNING') return op;
    if ((op.comboActiveIds || []).some((c) => c.choreId === quickId)) return op;
    attachedToCombo = true;
    return {
      ...op,
      comboActiveIds: [
        ...(op.comboActiveIds || []),
        {
          choreId: quickId,
          name: def.name,
          estMinutes: def.estMinutes || 5,
          completedAt: nowMs,
        },
      ],
    };
  });

  const draft = {
    ...p,
    xp: p.xp + baseXp,
    coins: (p.coins || 0) + coinGain,
    totalCoinsEarned: (p.totalCoinsEarned || 0) + coinGain,
    totalChores: (p.totalChores || 0) + 1,
    quickMissionsDay: todayIso,
    acceptedQuickMissions: (p.acceptedQuickMissions || []).filter((id) => id !== quickId),
    completedQuickMissions: [...completedToday, quickId],
    activeOperations: nextOps,
  };

  const evaluated = evaluateAchievements(draft);
  const newLevel = getLevelInfo(evaluated.progress.xp).level;

  return {
    ok: true,
    next: persist(evaluated.progress),
    xpEarned: baseXp,
    coinsEarned: coinGain,
    attachedToCombo,
    leveledUp: newLevel > prevLevel,
    newLevel,
    unlockedAchievements: evaluated.unlocked,
  };
}

export function completeBackgroundOperation(p, instanceId, nowMs = Date.now()) {
  const op = (p.activeOperations || []).find((o) => o.instanceId === instanceId);
  if (!op) return { ok: false, error: 'Operation not found.' };

  // Strict duplicate reward prevention
  if (op.rewardedComplete || (p.rewardedOperationIds || []).includes(instanceId)) {
    return { ok: false, error: 'Operation reward already claimed.' };
  }

  const timing = computeOperationTiming(op, nowMs);
  const comboChores = op.comboActiveIds || [];
  const hasCombo = comboChores.length > 0;

  const finishXp = 20;
  const comboBonusCoins = hasCombo ? 25 : 0;
  const baseCoins = 10;
  const totalCoins = baseCoins + comboBonusCoins;

  const comboMinutesSum = comboChores.reduce((sum, c) => sum + (c.estMinutes || 4), 0);
  const waitingUtilizedMin = Math.min(op.durationMin, comboMinutesSum);
  const timeSavedMin = hasCombo ? waitingUtilizedMin : 0;

  const prevLevel = getLevelInfo(p.xp).level;

  const historyRecord = {
    instanceId: op.instanceId,
    choreId: op.choreId,
    name: op.name,
    icon: op.icon,
    durationMin: op.durationMin,
    elapsedMin: Math.max(1, Math.round(timing.elapsedSec / 60)),
    waitingUtilizedMin,
    timeSavedMin,
    comboChores,
    xpEarned: finishXp,
    coinsEarned: totalCoins,
    comboBonusCoins,
    completedAt: nowMs,
    date: isoDay(),
  };

  const draft = {
    ...p,
    xp: p.xp + finishXp,
    coins: (p.coins || 0) + totalCoins,
    totalCoinsEarned: (p.totalCoinsEarned || 0) + totalCoins,
    totalChores: (p.totalChores || 0) + 1,
    totalTimeSavedMin: (p.totalTimeSavedMin || 0) + timeSavedMin,
    timeComboCount: (p.timeComboCount || 0) + (hasCombo ? 1 : 0),
    activeOperations: (p.activeOperations || []).filter((o) => o.instanceId !== instanceId),
    operationHistory: [historyRecord, ...(p.operationHistory || [])].slice(0, 30),
    rewardedOperationIds: [...(p.rewardedOperationIds || []), instanceId].slice(-50),
  };

  const evaluated = evaluateAchievements(draft);
  const newLevel = getLevelInfo(evaluated.progress.xp).level;

  return {
    ok: true,
    next: persist(evaluated.progress),
    summary: historyRecord,
    xpEarned: finishXp,
    coinsEarned: totalCoins,
    comboBonusCoins,
    timeSavedMin,
    leveledUp: newLevel > prevLevel,
    newLevel,
    unlockedAchievements: evaluated.unlocked,
  };
}


// ==================== SMART HOUSEHOLD ROUTINE MODE ====================
export function saveHouseholdRoutine(p, householdRoutine) {
  return persist({ ...p, householdRoutine });
}

export function generateHouseholdRoutine(
  p,
  { tasks, members, deadlineHHMM, energy = 'normal', windowMinutes, startEpochMs = Date.now(), aiNote = '' }
) {
  const cleanTasks = tasks.map((t) => ({
    ...t,
    status: 'Upcoming',
    extraMin: 0,
    actualEndMin: null,
    completedAt: null,
    rewarded: false,
  }));

  const schedule = optimizeHouseholdRoutine({
    tasks: cleanTasks,
    members,
    windowMinutes,
    energy,
    startEpochMs,
    currentOffsetMin: 0,
  });

  const routine = {
    date: isoDay(),
    deadlineHHMM,
    energy,
    windowMinutes,
    startEpochMs,
    members,
    schedule,
    aiNote,
    lastRescheduledAt: startEpochMs,
  };

  return persist({ ...p, householdRoutine: routine });
}

export function updateHouseholdTaskStatus(p, taskId, action, extraMin = 5, nowMs = Date.now()) {
  const hr = p.householdRoutine;
  if (!hr || !Array.isArray(hr.schedule?.items)) {
    return { ok: false, error: 'No active household routine.' };
  }

  const startEpochMs = hr.startEpochMs || nowMs;
  const currentOffsetMin = Math.max(0, Math.round((nowMs - startEpochMs) / 60_000));
  const target = hr.schedule.items.find((it) => it.id === taskId);
  if (!target) return { ok: false, error: 'Activity not found.' };

  let xpEarned = 0;
  let coinsEarned = 0;
  let totalChoresInc = 0;
  let message = '';

  const updatedTasks = hr.schedule.items.map((it) => {
    if (it.id !== taskId) return it;

    if (action === 'start') {
      if (it.status === 'Completed') return it;
      message = `Started "${it.name}" (${it.memberName}).`;
      return {
        ...it,
        status: 'In progress',
        startMin: currentOffsetMin,
        needsAttention: false,
      };
    }

    if (action === 'delay') {
      if (it.status === 'Completed') return it;
      const add = Math.max(1, Math.min(60, Number(extraMin) || 5));
      message = `"${it.name}" extended by +${add}m — remaining schedule recalculated.`;
      return {
        ...it,
        durationMin: it.durationMin + add,
        status: it.status === 'In progress' ? 'In progress' : 'Needs attention',
        needsAttention: it.supervisionRequired,
      };
    }

    if (action === 'attention') {
      return {
        ...it,
        status: 'Needs attention',
        needsAttention: true,
      };
    }

    if (action === 'complete') {
      if (it.status === 'Completed') return it;
      const actualEnd = Math.max(
        it.startMin + 1,
        Math.min(it.endMin, currentOffsetMin > it.startMin ? currentOffsetMin : it.startMin + Math.max(1, it.durationMin - 2))
      );
      if (!it.rewarded) {
        xpEarned = 15;
        coinsEarned = 10;
        totalChoresInc = 1;
      }
      message = `Confirmed "${it.name}" complete! Remaining tasks updated.`;
      return {
        ...it,
        status: 'Completed',
        actualEndMin: actualEnd,
        completedAt: nowMs,
        needsAttention: false,
        rewarded: true,
      };
    }

    return it;
  });

  const recalc = optimizeHouseholdRoutine({
    tasks: updatedTasks,
    members: hr.members,
    windowMinutes: hr.windowMinutes,
    startEpochMs,
    currentOffsetMin,
  });

  const prevLevel = getLevelInfo(p.xp).level;
  const draft = {
    ...p,
    xp: p.xp + xpEarned,
    coins: (p.coins || 0) + coinsEarned,
    totalCoinsEarned: (p.totalCoinsEarned || 0) + coinsEarned,
    totalChores: (p.totalChores || 0) + totalChoresInc,
    householdRoutine: {
      ...hr,
      schedule: recalc,
      lastRescheduledAt: nowMs,
    },
  };

  const evaluated = evaluateAchievements(draft);
  const newLevel = getLevelInfo(evaluated.progress.xp).level;

  return {
    ok: true,
    next: persist(evaluated.progress),
    message,
    xpEarned,
    coinsEarned,
    leveledUp: newLevel > prevLevel,
    newLevel,
    unlockedAchievements: evaluated.unlocked,
    feasible: recalc.feasible,
    overrunMin: recalc.overrunMin,
  };
}

export function resetHouseholdRoutine(p) {
  return persist({ ...p, householdRoutine: null });
}


// ==================== DEMO RESET (CHORES ONLY) ====================
export function resetDemoChores(p) {
  const todayIso = isoDay();
  const nextRewardedDays = { ...(p.rewardedDays || {}) };
  delete nextRewardedDays[todayIso];

  return persist({
    ...p,
    done: [],
    rewardedDays: nextRewardedDays,
    acceptedQuickMissions: [],
    completedQuickMissions: [],
  });
}
