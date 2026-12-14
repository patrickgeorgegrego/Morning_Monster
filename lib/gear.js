export const HERO_GEAR = [
  {
    id: 'broom_blade',
    name: 'Sunfire Broom',
    icon: '🧹',
    rarity: 'COMMON',
    color: '#ff8a4c',
    desc: '+10% XP on every boss clear.',
    bonus: { xpPct: 10 },
    unlockText: 'Unlocked at Level 1',
    isUnlocked: () => true,
  },
  {
    id: 'chrono_sundial',
    name: 'Chrono Sundial',
    icon: '⏳',
    rarity: 'RARE',
    color: '#38d9f5',
    desc: '+35s extra speed-bonus time per fight.',
    bonus: { extraSeconds: 35 },
    unlockText: 'Slay 2 bosses total',
    isUnlocked: (p) => totalBossesSlain(p) >= 2,
  },
  {
    id: 'suds_aegis',
    name: 'Aegis of Suds',
    icon: '🛡️',
    rarity: 'RARE',
    color: '#2ee59d',
    desc: 'Lowers slay threshold by 4% (easier crit kills).',
    bonus: { thresholdReduction: 4 },
    unlockText: 'Defeat Sink Slime once',
    isUnlocked: (p) => hasSlainBoss(p, 'dishes'),
  },
  {
    id: 'valor_cloak',
    name: 'Quilted Valor Cloak',
    icon: '🧥',
    rarity: 'EPIC',
    color: '#a855f7',
    desc: '+20% XP on every boss clear.',
    bonus: { xpPct: 20 },
    unlockText: 'Defeat Blanket Beast once',
    isUnlocked: (p) => hasSlainBoss(p, 'bed'),
  },
  {
    id: 'arcane_visor',
    name: 'Scanner Visor',
    icon: '🥽',
    rarity: 'EPIC',
    color: '#f45dff',
    desc: '+15s bonus time & +15% XP boost.',
    bonus: { extraSeconds: 15, xpPct: 15 },
    unlockText: 'Reach Level 2 (500+ XP)',
    isUnlocked: (p) => (p.xp || 0) >= 500,
  },
  {
    id: 'solar_crown',
    name: 'Dawn Sovereign Crown',
    icon: '👑',
    rarity: 'MYTHIC',
    color: '#fbbf24',
    desc: '+30% XP & +45s bonus timer.',
    bonus: { xpPct: 30, extraSeconds: 45 },
    unlockText: 'Conquer 6 bosses in a single day',
    isUnlocked: (p) =>
      Object.values(p.history || {}).some((rec) => (rec?.done?.length || 0) >= 6),
  },
];

function hasSlainBoss(p, choreId) {
  if ((p.done || []).includes(choreId)) return true;
  return Object.values(p.history || {}).some((rec) => (rec?.done || []).includes(choreId));
}

function totalBossesSlain(p) {
  const fromHistory = Object.values(p.history || {}).reduce(
    (sum, rec) => sum + (rec?.done?.length || 0),
    0
  );
  return Math.max(fromHistory, (p.done || []).length);
}

export function getGearBonuses(equippedIds = []) {
  return equippedIds.reduce(
    (acc, id) => {
      const item = HERO_GEAR.find((g) => g.id === id);
      if (!item) return acc;
      acc.xpMultiplier += (item.bonus.xpPct || 0) / 100;
      acc.extraSeconds += item.bonus.extraSeconds || 0;
      acc.thresholdReduction += item.bonus.thresholdReduction || 0;
      return acc;
    },
    { xpMultiplier: 1, extraSeconds: 0, thresholdReduction: 0 }
  );
}
