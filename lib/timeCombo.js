import { CHORES } from './chores.js';

export const BACKGROUND_CHORES = [
  {
    id: 'laundry_wash',
    name: 'Washing Machine',
    monster: 'Spin-Cycle Leviathan',
    icon: '🧺',
    taskType: 'background',
    location: 'laundry',
    equipment: 'washer',
    estMinutes: 40,
    minMinutes: 5,
    maxMinutes: 90,
    supervisionRequired: false,
    safetyLevel: 'standard',
    safetyRequirements: 'Latch washer door firmly and ensure drain hose is secure.',
    startAction: 'Load clothes, add detergent, and start the wash cycle',
    completionAction: 'Unload wet laundry promptly to keep fabrics fresh',
    checkpoints: [
      { id: 'cp_mid', atPct: 50, label: 'Mid-cycle check: confirm steady spin & no leaks' },
      { id: 'cp_end', atPct: 90, label: 'Cycle almost done: prepare laundry basket' },
    ],
    accent: '#38d9f5',
  },
  {
    id: 'soak_clothes',
    name: 'Soak Clothes',
    monster: 'Stain Hydra',
    icon: '🫧',
    taskType: 'background',
    location: 'laundry',
    equipment: 'soak_tub',
    estMinutes: 20,
    minMinutes: 5,
    maxMinutes: 60,
    supervisionRequired: false,
    safetyLevel: 'standard',
    safetyRequirements: 'Keep soaking basin out of reach of pets and children.',
    startAction: 'Submerge stained clothes in warm soapy soaking tub',
    completionAction: 'Drain soaking water and rinse garments thoroughly',
    checkpoints: [
      { id: 'cp_stain', atPct: 75, label: 'Check stain release and agitate gently' },
    ],
    accent: '#60a5fa',
  },
  {
    id: 'rice_cooker',
    name: 'Rice Cooker',
    monster: 'Steam Golem',
    icon: '🍚',
    taskType: 'background',
    location: 'kitchen',
    equipment: 'rice_cooker',
    estMinutes: 25,
    minMinutes: 5,
    maxMinutes: 60,
    supervisionRequired: false,
    safetyLevel: 'standard',
    safetyRequirements: 'Keep steam vent unobstructed and away from overhanging cabinets.',
    startAction: 'Rinse rice, measure water, and switch cooker to Cook',
    completionAction: 'Fluff steamed rice and verify Keep Warm mode',
    checkpoints: [
      { id: 'cp_bowls', atPct: 80, label: 'Steam nearing finish: set out serving bowls' },
    ],
    accent: '#fbbf24',
  },
  {
    id: 'boil_water',
    name: 'Boil Water (Supervised)',
    monster: 'Kettle Wyrm',
    icon: '♨️',
    taskType: 'background',
    location: 'kitchen',
    equipment: 'stove',
    estMinutes: 10,
    minMinutes: 2,
    maxMinutes: 25,
    supervisionRequired: true,
    safetyLevel: 'critical',
    allowedLocationsDuringWait: ['kitchen'],
    safetyRequirements: 'SUPERVISION REQUIRED: Stay in the kitchen area. Never leave an active burner unattended.',
    startAction: 'Place kettle/pot on burner with lid slightly vented',
    completionAction: 'Turn off burner immediately and pour safely',
    checkpoints: [
      { id: 'cp_boil_mid', atPct: 50, label: 'SAFETY CHECK: Inspect heat & steam level' },
      { id: 'cp_boil_end', atPct: 85, label: 'SAFETY CHECK: Prepare to turn off burner' },
    ],
    accent: '#ff476f',
  },
  {
    id: 'simmer_cook',
    name: 'Stovetop Simmer',
    monster: 'Caldron Fiend',
    icon: '🍲',
    taskType: 'background',
    location: 'kitchen',
    equipment: 'stove',
    estMinutes: 20,
    minMinutes: 5,
    maxMinutes: 60,
    supervisionRequired: true,
    safetyLevel: 'critical',
    allowedLocationsDuringWait: ['kitchen'],
    safetyRequirements: 'SUPERVISION REQUIRED: Keep pot within sight—pair only with quick kitchen chores.',
    startAction: 'Bring pot to gentle simmer and lower flame',
    completionAction: 'Turn off stove and transfer food safely',
    checkpoints: [
      { id: 'cp_stir', atPct: 45, label: 'SAFETY CHECK: Stir pot and adjust burner heat' },
      { id: 'cp_off', atPct: 85, label: 'SAFETY CHECK: Final stir & prepare to shut off flame' },
    ],
    accent: '#ff7a45',
  },
  {
    id: 'dryer',
    name: 'Clothes Dryer',
    monster: 'Lint Phantasm',
    icon: '🌀',
    taskType: 'background',
    location: 'laundry',
    equipment: 'dryer',
    estMinutes: 35,
    minMinutes: 5,
    maxMinutes: 90,
    supervisionRequired: false,
    safetyLevel: 'standard',
    dependsOn: 'laundry_wash',
    safetyRequirements: 'Clear lint trap completely before starting the drying cycle.',
    startAction: 'Clean lint trap, load damp clothes, and start dryer',
    completionAction: 'Remove warm clothes immediately to avoid wrinkles',
    checkpoints: [
      { id: 'cp_dry', atPct: 85, label: 'Check dryness & clear surface for folding' },
    ],
    accent: '#a855f7',
  },
];

export const QUICK_ACTIVE_CHORES = [
  {
    id: 'quick_desk',
    name: 'Organize your desk',
    icon: '🗂️',
    taskType: 'active',
    location: 'bedroom',
    equipment: 'hands',
    estMinutes: 5,
    xpReward: 20,
    coinReward: 15,
    energyFit: ['low', 'normal', 'turbo'],
  },
  {
    id: 'quick_counter',
    name: 'Clean the kitchen counter',
    icon: '🧽',
    taskType: 'active',
    location: 'kitchen',
    equipment: 'cloth',
    estMinutes: 7,
    xpReward: 20,
    coinReward: 15,
    energyFit: ['low', 'normal', 'turbo'],
  },
  {
    id: 'quick_fold_dried',
    name: 'Fold already-dried clothes',
    icon: '👕',
    taskType: 'active',
    location: 'bedroom',
    equipment: 'hands',
    estMinutes: 8,
    xpReward: 20,
    coinReward: 15,
    energyFit: ['low', 'normal', 'turbo'],
  },
  {
    id: 'quick_sweep',
    name: 'Sweep living room',
    icon: '🧹',
    taskType: 'active',
    location: 'living_room',
    equipment: 'broom',
    estMinutes: 10,
    xpReward: 20,
    coinReward: 20,
    energyFit: ['normal', 'turbo'],
  },
  {
    id: 'quick_bookshelf',
    name: 'Arrange your bookshelf',
    icon: '📚',
    taskType: 'active',
    location: 'living_room',
    equipment: 'hands',
    estMinutes: 10,
    xpReward: 20,
    coinReward: 15,
    energyFit: ['low', 'normal', 'turbo'],
  },
  {
    id: 'quick_cupboard',
    name: 'Organize kitchen cupboard',
    icon: '🥣',
    taskType: 'active',
    location: 'kitchen',
    equipment: 'hands',
    estMinutes: 8,
    xpReward: 20,
    coinReward: 15,
    energyFit: ['normal', 'turbo'],
  },
  {
    id: 'quick_mop',
    name: 'Mop kitchen floor',
    icon: '🪣',
    taskType: 'active',
    location: 'kitchen',
    equipment: 'mop',
    estMinutes: 12,
    xpReward: 25,
    coinReward: 20,
    energyFit: ['turbo', 'normal'],
  },
];

export function getBackgroundChore(choreId) {
  return BACKGROUND_CHORES.find((c) => c.id === choreId) || null;
}

export function getAnyActiveChore(choreId) {
  return (
    CHORES.find((c) => c.id === choreId) ||
    QUICK_ACTIVE_CHORES.find((c) => c.id === choreId) ||
    null
  );
}

export function computeOperationTiming(op, nowMs = Date.now()) {
  if (!op) {
    return {
      elapsedSec: 0,
      remainingSec: 0,
      remainingMinCeil: 0,
      pct: 0,
      isFinished: false,
      dueCheckpoints: [],
    };
  }

  const totalMs = Math.max(1000, (op.durationSec || 60) * 1000);
  const pausedMs = op.accumulatedPauseMs || 0;
  const effectiveNow = op.status === 'PAUSED' && op.pausedAt ? op.pausedAt : nowMs;
  const elapsedMs = Math.max(0, effectiveNow - op.startedAt - pausedMs);
  const remainingMs = Math.max(0, totalMs - elapsedMs);
  const elapsedSec = Math.floor(elapsedMs / 1000);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const pct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
  const isFinished = remainingMs === 0;

  const dueCheckpoints = (op.checkpoints || []).filter(
    (cp) => pct >= cp.atPct && !cp.completed
  );

  return {
    elapsedSec,
    remainingSec,
    remainingMinCeil: Math.ceil(remainingSec / 60),
    pct,
    isFinished,
    dueCheckpoints,
  };
}

export function formatClockMMSS(totalSeconds = 0) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimeOfDay(epochMs) {
  if (!epochMs) return '--:--';
  return new Date(epochMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Smart Parallel Chore Scheduler:
 * - Starts suitable background chores early (respecting dependencies like wash -> dry and equipment conflicts).
 * - Schedules safety check-ins before background chores finish.
 * - Fits compatible active chores into waiting windows without overlapping two full-attention tasks.
 * - Enforces safety rules: supervised stove chores only allow kitchen-located active chores during their run.
 * - Respects transition buffers, available time, and energy level.
 */
export function buildParallelSchedule({
  availableMinutes = 60,
  energy = 'normal',
  selectedIds = [],
  customDurations = {},
  doneIds = [],
}) {
  const totalBudget = Math.max(5, Math.min(180, Number(availableMinutes) || 60));
  const transitionBuf = energy === 'low' ? 2 : 1;

  const candidateIds = selectedIds.length
    ? selectedIds
    : [...CHORES.filter((c) => !doneIds.includes(c.id)).map((c) => c.id), 'laundry_wash'];

  const bgPool = [];
  const activePool = [];

  for (const id of candidateIds) {
    const bg = getBackgroundChore(id);
    if (bg) {
      const dur = Math.max(
        bg.minMinutes || 2,
        Math.min(bg.maxMinutes || 120, Number(customDurations[id]) || bg.estMinutes)
      );
      bgPool.push({ ...bg, estMinutes: dur });
      continue;
    }
    const act = getAnyActiveChore(id);
    if (act && !doneIds.includes(act.id)) {
      activePool.push({ ...act });
    }
  }

  // Order background tasks: independent tasks first, dependent tasks (e.g. dryer after washer) later
  const bgOrdered = [...bgPool].sort((a, b) => {
    if (a.dependsOn && !b.dependsOn) return 1;
    if (!a.dependsOn && b.dependsOn) return -1;
    return b.estMinutes - a.estMinutes;
  });

  // Order active tasks by energy level (and group by location when normal/low)
  const activeOrdered = [...activePool].sort((a, b) => {
    if (energy === 'low') return a.estMinutes - b.estMinutes;
    if (energy === 'turbo') return b.estMinutes - a.estMinutes;
    return a.estMinutes - b.estMinutes;
  });

  const timeline = [];
  const equipmentBusy = []; // { equipment, startMin, endMin }
  const bgEndByChoreId = {};
  let bgCursor = 0;

  // 1. Place Background Chores early (respecting dependencies, equipment, and total budget)
  for (const bg of bgOrdered) {
    let earliestStart = bgCursor;
    if (bg.dependsOn && bgEndByChoreId[bg.dependsOn] !== undefined) {
      earliestStart = Math.max(earliestStart, bgEndByChoreId[bg.dependsOn] + transitionBuf);
    }
    for (const busy of equipmentBusy) {
      if (busy.equipment === bg.equipment && earliestStart < busy.endMin) {
        earliestStart = busy.endMin + transitionBuf;
      }
    }

    // Reserve at least 2 min for start setup & fit within budget if possible
    const endMin = earliestStart + bg.estMinutes;
    if (endMin > totalBudget && timeline.some((t) => t.taskType === 'background')) {
      continue;
    }
    const clampedEnd = Math.min(totalBudget, endMin);
    if (clampedEnd - earliestStart < 3) continue;

    const actualDur = clampedEnd - earliestStart;
    const checkpoints = (bg.checkpoints || []).map((cp) => ({
      atMin: Math.min(clampedEnd - 1, Math.max(earliestStart + 1, Math.round(earliestStart + (actualDur * cp.atPct) / 100))),
      label: cp.label,
      pct: cp.atPct,
      safetyCritical: Boolean(bg.supervisionRequired),
    }));

    timeline.push({
      id: `bg-${bg.id}`,
      choreId: bg.id,
      name: bg.name,
      icon: bg.icon,
      taskType: 'background',
      startMin: earliestStart,
      endMin: clampedEnd,
      durationMin: actualDur,
      location: bg.location,
      equipment: bg.equipment,
      supervisionRequired: Boolean(bg.supervisionRequired),
      safetyRequirements: bg.safetyRequirements,
      allowedLocationsDuringWait: bg.allowedLocationsDuringWait || null,
      checkpoints,
    });

    equipmentBusy.push({ equipment: bg.equipment, startMin: earliestStart, endMin: clampedEnd });
    bgEndByChoreId[bg.id] = clampedEnd;
    // Stagger next independent background task by 2m setup time
    bgCursor = earliestStart + 2;
  }

  // 2. Fit Active Chores sequentially in user's attention lane, preferring waiting windows!
  let attentionCursor = timeline.some((t) => t.taskType === 'background') ? 2 : 0;
  let lastLocation = null;
  const scheduledActive = [];
  const unscheduledActive = [...activeOrdered];

  while (unscheduledActive.length > 0 && attentionCursor < totalBudget) {
    // Check which background tasks are currently running at attentionCursor
    const runningBgs = timeline.filter(
      (t) => t.taskType === 'background' && attentionCursor >= t.startMin && attentionCursor < t.endMin
    );

    const supervisedRestriction = runningBgs.find((bg) => bg.supervisionRequired && bg.allowedLocationsDuringWait);

    // Pick best next active task that fits remaining time & safety/equipment rules
    let chosenIdx = -1;
    let bestScore = -999;

    for (let i = 0; i < unscheduledActive.length; i += 1) {
      const act = unscheduledActive[i];
      if (attentionCursor + act.estMinutes > totalBudget) continue;

      // Equipment conflict check against running background ops
      const eqConflict = runningBgs.some((bg) => bg.equipment === act.equipment);
      if (eqConflict) continue;

      // Safety supervision check: if a stove/boil task is running, ONLY allow tasks in allowed locations!
      if (
        supervisedRestriction &&
        !supervisedRestriction.allowedLocationsDuringWait.includes(act.location)
      ) {
        continue;
      }

      // Score candidate: prefer fitting inside waiting window, same location, and energy alignment
      let score = 0;
      if (runningBgs.length > 0) score += 20; // parallel time-combo bonus!
      if (lastLocation && act.location === lastLocation) score += 10; // same location preference
      if (energy === 'low') score += Math.max(0, 15 - act.estMinutes);
      if (energy === 'turbo') score += act.estMinutes;
      if (score > bestScore) {
        bestScore = score;
        chosenIdx = i;
      }
    }

    if (chosenIdx === -1) {
      // If blocked by a supervised task ending soon, jump cursor to when that task finishes
      if (supervisedRestriction && supervisedRestriction.endMin + transitionBuf < totalBudget) {
        attentionCursor = supervisedRestriction.endMin + transitionBuf;
        continue;
      }
      break;
    }

    const chosen = unscheduledActive.splice(chosenIdx, 1)[0];
    const startMin = attentionCursor;
    const endMin = startMin + chosen.estMinutes;
    const parentBg = runningBgs[0] || null;

    const item = {
      id: `act-${chosen.id}`,
      choreId: chosen.id,
      name: chosen.name,
      icon: chosen.icon,
      taskType: 'active',
      startMin,
      endMin,
      durationMin: chosen.estMinutes,
      location: chosen.location,
      equipment: chosen.equipment,
      parentOperationId: parentBg ? parentBg.id : null,
      isQuickMission: Boolean(chosen.xpReward && !chosen.monster),
    };

    timeline.push(item);
    scheduledActive.push(item);
    lastLocation = chosen.location;
    attentionCursor = endMin + transitionBuf;
  }

  const bgBlocks = timeline.filter((t) => t.taskType === 'background');
  const parallelFinishMinute = timeline.reduce((max, t) => Math.max(max, t.endMin), 0);
  const sequentialMinutes = timeline.reduce((sum, t) => sum + t.durationMin, 0);
  const timeSavedMinutes = Math.max(0, sequentialMinutes - parallelFinishMinute);
  const comboChoresCount = scheduledActive.filter((a) => a.parentOperationId).length;

  const selectedIdsOut = timeline.map((t) => t.choreId);
  const activeOrder = scheduledActive.map((a) => a.choreId);
  const remainingBossOrder = [
    ...activeOrder,
    ...CHORES.map((c) => c.id).filter((id) => !activeOrder.includes(id)),
  ];

  let note = '';
  if (bgBlocks.length > 0 && comboChoresCount > 0) {
    note = `Time Combo active: running ${bgBlocks.length} background op${bgBlocks.length > 1 ? 's' : ''} while clearing ${comboChoresCount} active chore${comboChoresCount > 1 ? 's' : ''} saves ~${timeSavedMinutes}m!`;
  } else if (bgBlocks.length > 0) {
    note = `Background operation scheduled (${bgBlocks[0].name}) — add quick active chores into its waiting window to save time.`;
  } else {
    note = `Sequential ${energy}-energy route: ${scheduledActive.length} active chores in ${parallelFinishMinute}m.`;
  }

  return {
    totalAvailableMinutes: totalBudget,
    sequentialMinutes,
    parallelFinishMinute,
    timeSavedMinutes,
    timeline: timeline.sort((a, b) => a.startMin - b.startMin),
    selectedIds: selectedIdsOut,
    order: remainingBossOrder,
    totalMinutes: parallelFinishMinute,
    bgSuggestions: bgBlocks.map((b) => ({ choreId: b.choreId, durationMin: b.durationMin })),
    note,
  };
}

/**
 * Generates Smart Suggestions ("YOU HAVE X MINUTES AVAILABLE!")
 * from currently running background operations.
 */
export function getSmartSuggestions({
  activeOps = [],
  doneIds = [],
  acceptedIds = [],
  completedQuickIds = [],
  nowMs = Date.now(),
}) {
  const runningOps = activeOps.filter((op) => op.status === 'RUNNING');
  if (runningOps.length === 0) {
    return { availableMinutes: 0, safetyRestricted: false, restrictedReason: '', suggestions: [] };
  }

  let maxWindowMin = 0;
  let safetyRestricted = false;
  let restrictedReason = '';
  const allowedLocations = new Set();
  const busyEquipments = new Set();

  for (const op of runningOps) {
    const timing = computeOperationTiming(op, nowMs);
    if (timing.remainingMinCeil > maxWindowMin) {
      maxWindowMin = timing.remainingMinCeil;
    }
    busyEquipments.add(op.equipment);
    if (op.supervisionRequired) {
      safetyRestricted = true;
      restrictedReason = `${op.name} requires supervision — showing kitchen-safe chores only.`;
      (op.allowedLocationsDuringWait || ['kitchen']).forEach((loc) => allowedLocations.add(loc));
    }
  }

  if (maxWindowMin <= 0) {
    return { availableMinutes: 0, safetyRestricted, restrictedReason, suggestions: [] };
  }

  const allActive = [
    ...CHORES.filter((c) => !doneIds.includes(c.id)).map((c) => ({
      ...c,
      isDailyBoss: true,
    })),
    ...QUICK_ACTIVE_CHORES.filter((q) => !completedQuickIds.includes(q.id)).map((q) => ({
      ...q,
      isDailyBoss: false,
    })),
  ];

  const suggestions = allActive
    .filter((item) => {
      if (item.estMinutes > maxWindowMin) return false;
      if (busyEquipments.has(item.equipment)) return false;
      if (safetyRestricted && !allowedLocations.has(item.location)) return false;
      return true;
    })
    .sort((a, b) => a.estMinutes - b.estMinutes)
    .slice(0, 5)
    .map((item) => ({
      ...item,
      accepted: acceptedIds.includes(item.id),
    }));

  return {
    availableMinutes: maxWindowMin,
    safetyRestricted,
    restrictedReason,
    suggestions,
  };
}
