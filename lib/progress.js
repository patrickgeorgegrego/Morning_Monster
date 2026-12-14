import { CHORES, QUEST_SECONDS, WIN_SCORE } from './chores';

// XP, streak, difficulty, weekly history, story, and monster diary are saved locally.
const KEY = 'morning-raid';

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

function emptyProgress() {
  return {
    xp: 0,
    streak: 0,
    lastWin: '',
    done: [],
    combo: 0,
    equippedGear: ['broom_blade'],
    customChores: [],
    difficulty: { tier: 1, winStreak: 0, failCount: 0 },
    history: {},
    diary: [],
    story: null,
    plan: null,
  };
}

function persist(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function load() {
  const empty = emptyProgress();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY)) || {};
    const p = {
      ...empty,
      ...raw,
      difficulty: { ...empty.difficulty, ...(raw.difficulty || {}) },
      history: raw.history || {},
      diary: Array.isArray(raw.diary) ? raw.diary : [],
      equippedGear: Array.isArray(raw.equippedGear) ? raw.equippedGear : ['broom_blade'],
      customChores: Array.isArray(raw.customChores) ? raw.customChores : [],
    };
    if (p.lastWin !== day()) {
      p.done = [];
      p.combo = 0;
    }
    if (p.lastWin !== day() && p.lastWin !== day(-1)) p.streak = 0;
    return p;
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

export function addWin(p, choreId, xp, meta = {}) {
  const todayStr = day();
  const todayIso = isoDay();
  const prevHistory = p.history || {};
  const dayRec = prevHistory[todayIso] || { done: [], choreTimes: {}, bestTime: null, xp: 0 };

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

  const allChores = [...CHORES, ...(p.customChores || [])];
  const chore = allChores.find((c) => c.id === choreId);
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

  const next = {
    ...p,
    xp: p.xp + xp,
    streak: p.lastWin === todayStr ? p.streak : p.lastWin === day(-1) ? p.streak + 1 : 1,
    lastWin: todayStr,
    done: [...new Set([...(p.lastWin === todayStr ? p.done : []), choreId])],
    combo: (p.lastWin === todayStr ? p.combo || 0 : 0) + 1,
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
        xp: (dayRec.xp || 0) + xp,
      },
    },
    diary: nextDiary,
  };
  return persist(next);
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

    // Count skipped chores for days that have started/passed (or past days in the 7-day window)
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
