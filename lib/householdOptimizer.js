// Smart Household Routine Mode:
// Deadline-first, dependency-aware, multi-member parallel routine optimizer with dynamic rescheduling.

export const DEFAULT_HOUSEHOLD_MEMBERS = [
  { id: 'parent', name: 'Parent (You)', avatar: '🦸', color: '#38d9f5' },
  { id: 'partner', name: 'Husband / Partner', avatar: '🧑‍🔧', color: '#a855f7' },
  { id: 'child', name: 'Child', avatar: '🎒', color: '#fbbf24' },
];

export const DEFAULT_HOUSEHOLD_TASKS = [
  {
    id: 'heat_water',
    name: 'Heat water for bathing & drinking',
    icon: '♨️',
    durationMin: 12,
    attentionType: 'intermittent', // setup + supervised check-in
    assignedTo: 'parent',
    prerequisites: [],
    startCondition: 'Start immediately so bath water is ready early',
    location: 'kitchen',
    equipment: 'stove_kettle',
    supervisionRequired: true,
    safetyNote: 'Stay in kitchen area while heating; check kettle/burner at 50% & finish.',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'wake_partner',
    name: 'Wake up husband',
    icon: '⏰',
    durationMin: 2,
    attentionType: 'continuous',
    assignedTo: 'parent',
    prerequisites: [],
    startCondition: 'Morning wakeup call',
    location: 'bedroom',
    equipment: 'none',
    supervisionRequired: false,
    safetyNote: '',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'wake_child',
    name: 'Wake up child',
    icon: '🌞',
    durationMin: 3,
    attentionType: 'continuous',
    assignedTo: 'parent',
    prerequisites: [],
    startCondition: 'Morning wakeup call',
    location: 'bedroom',
    equipment: 'none',
    supervisionRequired: false,
    safetyNote: '',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'prep_breakfast',
    name: 'Prepare breakfast',
    icon: '🍳',
    durationMin: 18,
    attentionType: 'intermittent',
    assignedTo: 'parent',
    prerequisites: [],
    startCondition: 'Must be ready when child finishes getting ready',
    location: 'kitchen',
    equipment: 'stove_pan',
    supervisionRequired: true,
    safetyNote: 'Stovetop supervision required; pair only with kitchen tasks.',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'prep_lunch',
    name: 'Prepare lunch',
    icon: '🍱',
    durationMin: 15,
    attentionType: 'intermittent',
    assignedTo: 'parent',
    prerequisites: [],
    startCondition: 'Overlap with breakfast prep; complete by breakfast finish',
    location: 'kitchen',
    equipment: 'prep_counter',
    supervisionRequired: true,
    safetyNote: 'Kitchen supervision when stove/appliances are active.',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'partner_ready',
    name: 'Husband gets ready & packs',
    icon: '👔',
    durationMin: 20,
    attentionType: 'continuous',
    assignedTo: 'partner',
    prerequisites: ['wake_partner'],
    startCondition: 'After husband wakes up',
    location: 'bedroom',
    equipment: 'none',
    supervisionRequired: false,
    safetyNote: '',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'child_blanket',
    name: 'Child folds blanket',
    icon: '🛏️',
    durationMin: 4,
    attentionType: 'continuous',
    assignedTo: 'child',
    prerequisites: ['wake_child'],
    startCondition: 'After waking up',
    location: 'bedroom',
    equipment: 'none',
    supervisionRequired: false,
    safetyNote: '',
    essential: false,
    linkedChoreId: 'blanket',
  },
  {
    id: 'child_bath',
    name: 'Child bathes',
    icon: '🚿',
    durationMin: 12,
    attentionType: 'continuous',
    assignedTo: 'child',
    prerequisites: ['heat_water', 'wake_child'],
    startCondition: 'Requires hot water & child awake',
    location: 'bathroom',
    equipment: 'bathroom',
    supervisionRequired: false,
    safetyNote: 'Verify safe warm water temperature before bathing.',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'child_uniform',
    name: 'Child wears uniform',
    icon: '🎒',
    durationMin: 8,
    attentionType: 'continuous',
    assignedTo: 'child',
    prerequisites: ['child_bath'],
    startCondition: 'After bathing is complete',
    location: 'bedroom',
    equipment: 'none',
    supervisionRequired: false,
    safetyNote: '',
    essential: true,
    linkedChoreId: null,
  },
  {
    id: 'final_checks',
    name: 'Final checks & departure',
    icon: '🚪',
    durationMin: 5,
    attentionType: 'continuous',
    assignedTo: 'parent',
    prerequisites: ['prep_breakfast', 'prep_lunch', 'child_uniform', 'partner_ready'],
    startCondition: 'Breakfast & lunch ready, everyone dressed before deadline',
    location: 'entryway',
    equipment: 'none',
    supervisionRequired: false,
    safetyNote: 'Check stove/burners OFF, bottles packed, keys & bags ready.',
    essential: true,
    linkedChoreId: 'bag',
  },
];

export function parseClockToTodayMs(hhmm, baseDate = new Date()) {
  const [hStr, mStr] = String(hhmm || '08:00').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const d = new Date(baseDate);
  d.setHours(Number.isFinite(h) ? h : 8, Number.isFinite(m) ? m : 0, 0, 0);
  return d.getTime();
}

export function formatOffsetClock(startEpochMs, offsetMin) {
  const d = new Date(startEpochMs + offsetMin * 60_000);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function defaultDeadlineHHMM(offsetMinutes = 60) {
  const d = new Date(Date.now() + offsetMinutes * 60_000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function currentHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Topological sort + cycle detection.
 */
function topoSortTasks(tasks) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const inDegree = new Map();
  const children = new Map();

  for (const t of tasks) {
    inDegree.set(t.id, 0);
    children.set(t.id, []);
  }
  for (const t of tasks) {
    for (const pre of t.prerequisites || []) {
      if (byId.has(pre)) {
        inDegree.set(t.id, (inDegree.get(t.id) || 0) + 1);
        children.get(pre).push(t.id);
      }
    }
  }

  const queue = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const sorted = [];
  while (queue.length > 0) {
    const id = queue.shift();
    sorted.push(byId.get(id));
    for (const ch of children.get(id) || []) {
      inDegree.set(ch, inDegree.get(ch) - 1);
      if (inDegree.get(ch) === 0) queue.push(ch);
    }
  }

  const hasCycle = sorted.length !== tasks.length;
  return { sorted, hasCycle, byId, children };
}

/**
 * Checks whether a candidate interval [start, end) conflicts for the assigned person,
 * equipment, or safety supervision rules against already-scheduled tasks.
 */
function hasScheduleConflict(candidate, start, end, scheduledList) {
  for (const other of scheduledList) {
    const overlaps = start < other.endMin && end > other.startMin;
    if (!overlaps) continue;

    // 1. Equipment conflict (same shared non-'none' equipment)
    if (
      candidate.equipment &&
      candidate.equipment !== 'none' &&
      other.equipment === candidate.equipment
    ) {
      return true;
    }

    // 2. Same-person rules
    if (candidate.assignedTo === other.assignedTo) {
      // Two continuous tasks for the same person NEVER overlap
      if (candidate.attentionType === 'continuous' && other.attentionType === 'continuous') {
        return true;
      }

      // A continuous task CANNOT overlap an intermittent task unless same location and short/compatible?
      // Rule: Do not schedule two tasks requiring the same person's full attention,
      // and never allow a supervised task to be left for a different room!
      if (
        (candidate.attentionType === 'continuous' && other.attentionType === 'intermittent') ||
        (candidate.attentionType === 'intermittent' && other.attentionType === 'continuous')
      ) {
        const sup = candidate.supervisionRequired || other.supervisionRequired;
        if (sup || candidate.location !== other.location) {
          return true;
        }
        // Even in same location, continuous needs full attention; only allow background overlap!
        return true;
      }

      // Two intermittent tasks for same person (e.g. prep_breakfast + prep_lunch in kitchen):
      // Allow overlap ONLY if in the same location, after a 3-min initial setup stagger!
      if (candidate.attentionType === 'intermittent' && other.attentionType === 'intermittent') {
        if (candidate.location !== other.location) {
          return true;
        }
        // Require staggered setup (cannot start within 3m of each other's start)
        if (Math.abs(start - other.startMin) < 3) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Core Deadline-Based Parallel Household Routine Optimizer.
 * Supports initial planning AND dynamic rescheduling when tasks finish early or run late.
 */
export function optimizeHouseholdRoutine({
  tasks = [],
  members = DEFAULT_HOUSEHOLD_MEMBERS,
  windowMinutes = 60,
  energy = 'normal',
  startEpochMs = Date.now(),
  currentOffsetMin = 0,
}) {
  const budget = Math.max(5, Math.min(360, Number(windowMinutes) || 60));
  const transitionGap = energy === 'low' ? 2 : 1;
  const { sorted, hasCycle, byId, children } = topoSortTasks(tasks);

  if (hasCycle) {
    return {
      feasible: false,
      hasCycle: true,
      windowMinutes: budget,
      startEpochMs,
      projectedFinishMin: 0,
      overrunMin: 0,
      sequentialMinutes: 0,
      timeSavedMin: 0,
      items: [],
      bottlenecks: ['Circular prerequisite dependency detected. Remove cyclic prerequisites.'],
      suggestions: ['Review prerequisites so tasks form a clear step-by-step order.'],
    };
  }

  // Forward pass (unconstrained critical path earliest start/finish) for slack calculation
  const estStart = new Map();
  const estFinish = new Map();
  for (const t of sorted) {
    let s = 0;
    for (const pre of t.prerequisites || []) {
      if (estFinish.has(pre)) s = Math.max(s, estFinish.get(pre));
    }
    const dur = Math.max(1, Number(t.durationMin) + (Number(t.extraMin) || 0));
    estStart.set(t.id, s);
    estFinish.set(t.id, s + dur);
  }

  // Backward pass from budget deadline to compute latestStart & slack
  const latestFinish = new Map();
  const latestStart = new Map();
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const t = sorted[i];
    const dur = Math.max(1, Number(t.durationMin) + (Number(t.extraMin) || 0));
    const chList = children.get(t.id) || [];
    let lf = budget;
    for (const chId of chList) {
      if (latestStart.has(chId)) {
        lf = Math.min(lf, latestStart.get(chId) - transitionGap);
      }
    }
    latestFinish.set(t.id, lf);
    latestStart.set(t.id, lf - dur);
  }

  // Priority queue scheduling:
  // 1. Keep Completed & In progress tasks anchored first (dynamic rescheduling stability!)
  const scheduled = [];
  const scheduledMap = new Map();

  for (const t of sorted) {
    const dur = Math.max(1, Number(t.durationMin) + (Number(t.extraMin) || 0));
    if (t.status === 'Completed') {
      const s = typeof t.startMin === 'number' ? t.startMin : 0;
      const e = typeof t.actualEndMin === 'number' ? t.actualEndMin : s + dur;
      const rec = {
        ...t,
        durationMin: dur,
        startMin: s,
        endMin: e,
        latestFinishMin: latestFinish.get(t.id),
        slackMin: 0,
        status: 'Completed',
      };
      scheduled.push(rec);
      scheduledMap.set(t.id, rec);
    } else if (t.status === 'In progress') {
      const s = typeof t.startMin === 'number' ? t.startMin : currentOffsetMin;
      const e = Math.max(currentOffsetMin + 1, s + dur);
      const needsAttn = Boolean(t.supervisionRequired && currentOffsetMin - s >= Math.floor(dur / 2));
      const rec = {
        ...t,
        durationMin: dur,
        startMin: s,
        endMin: e,
        latestFinishMin: latestFinish.get(t.id),
        slackMin: (latestFinish.get(t.id) ?? budget) - e,
        status: t.needsAttention || needsAttn ? 'Needs attention' : 'In progress',
      };
      scheduled.push(rec);
      scheduledMap.set(t.id, rec);
    }
  }

  // 2. Schedule remaining tasks ordered by:
  //    - Prerequisites met
  //    - Essential first
  //    - Earliest latestStart (worked backwards from deadline!)
  const remaining = sorted.filter((t) => !scheduledMap.has(t.id));
  const pending = [...remaining];
  let safetyGuard = 0;

  while (pending.length > 0 && safetyGuard < 500) {
    safetyGuard += 1;
    const ready = pending.filter((t) =>
      (t.prerequisites || []).every((pre) => !byId.has(pre) || scheduledMap.has(pre))
    );

    if (ready.length === 0) break;

    ready.sort((a, b) => {
      if (Boolean(a.essential) !== Boolean(b.essential)) return a.essential ? -1 : 1;
      const la = latestStart.get(a.id) ?? 999;
      const lb = latestStart.get(b.id) ?? 999;
      if (la !== lb) return la - lb;
      return (b.durationMin || 5) - (a.durationMin || 5);
    });

    const chosen = ready[0];
    const idx = pending.findIndex((p) => p.id === chosen.id);
    pending.splice(idx, 1);

    const dur = Math.max(1, Number(chosen.durationMin) + (Number(chosen.extraMin) || 0));
    let minStart = currentOffsetMin;
    let waitingForPrereq = false;

    for (const pre of chosen.prerequisites || []) {
      const preRec = scheduledMap.get(pre);
      if (preRec) {
        if (preRec.status !== 'Completed') waitingForPrereq = true;
        minStart = Math.max(minStart, preRec.endMin + transitionGap);
      }
    }

    // Find earliest conflict-free slot >= minStart
    let candidateStart = minStart;
    while (
      hasScheduleConflict(chosen, candidateStart, candidateStart + dur, scheduled) &&
      candidateStart < budget + 180
    ) {
      candidateStart += 1;
    }

    const endMin = candidateStart + dur;
    const lf = latestFinish.get(chosen.id) ?? budget;
    const slackMin = lf - endMin;

    let status = 'Upcoming';
    if (waitingForPrereq) {
      status = 'Waiting';
    } else if (chosen.supervisionRequired && endMin > budget) {
      status = 'Needs attention';
    }

    const rec = {
      ...chosen,
      durationMin: dur,
      startMin: candidateStart,
      endMin,
      latestFinishMin: lf,
      slackMin,
      status,
      startClock: formatOffsetClock(startEpochMs, candidateStart),
      endClock: formatOffsetClock(startEpochMs, endMin),
    };
    scheduled.push(rec);
    scheduledMap.set(chosen.id, rec);
  }

  // Enrich all items with formatted clocks & member info
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const items = scheduled
    .map((item) => {
      const mem = memberMap.get(item.assignedTo) || members[0];
      return {
        ...item,
        memberName: mem?.name || item.assignedTo,
        memberAvatar: mem?.avatar || '🧑',
        memberColor: mem?.color || '#38d9f5',
        startClock: formatOffsetClock(startEpochMs, item.startMin),
        endClock: formatOffsetClock(startEpochMs, item.endMin),
        overDeadline: item.endMin > budget,
      };
    })
    .sort((a, b) => a.startMin - b.startMin || (a.essential ? -1 : 1));

  const projectedFinishMin = items.reduce((m, it) => Math.max(m, it.endMin), 0);
  const sequentialMinutes = items.reduce((sum, it) => sum + it.durationMin, 0);
  const timeSavedMin = Math.max(0, sequentialMinutes - projectedFinishMin);
  const overrunMin = Math.max(0, projectedFinishMin - budget);
  const feasible = overrunMin === 0;

  // Bottleneck & Practical Suggestion Generation when infeasible (or tight!)
  const bottlenecks = [];
  const suggestions = [];

  if (!feasible) {
    const lateItems = items.filter((it) => it.endMin > budget);
    const essentialLate = lateItems.filter((it) => it.essential);
    bottlenecks.push(
      `Projected finish (${formatOffsetClock(startEpochMs, projectedFinishMin)}) exceeds your ${formatOffsetClock(startEpochMs, budget)} deadline by ${overrunMin}m.`
    );

    if (essentialLate.length > 0) {
      const worst = essentialLate[essentialLate.length - 1];
      bottlenecks.push(
        `Critical chain ends at "${worst.name}" (${worst.endMin}m vs ${budget}m limit).`
      );
    }

    // Check which person has the heaviest total workload
    const loadByPerson = new Map();
    for (const it of items) {
      if (it.status === 'Completed') continue;
      loadByPerson.set(it.assignedTo, (loadByPerson.get(it.assignedTo) || 0) + it.durationMin);
    }
    let busiest = null;
    for (const [pid, load] of loadByPerson.entries()) {
      if (!busiest || load > busiest.load) busiest = { pid, load };
    }
    if (busiest) {
      const mem = memberMap.get(busiest.pid);
      suggestions.push(
        `Reassign a task from ${mem?.name || busiest.pid} (${busiest.load}m total load) to another family member.`
      );
    }

    const nonEssential = items.filter((it) => !it.essential && it.status !== 'Completed');
    if (nonEssential.length > 0) {
      suggestions.push(
        `Defer optional task "${nonEssential[0].name}" (-${nonEssential[0].durationMin}m) until after departure.`
      );
    }

    const longestIncomplete = [...items]
      .filter((it) => it.status !== 'Completed')
      .sort((a, b) => b.durationMin - a.durationMin)[0];
    if (longestIncomplete) {
      suggestions.push(
        `Trim "${longestIncomplete.name}" (${longestIncomplete.durationMin}m) by pre-packing the night before or extend deadline by ${overrunMin}m.`
      );
    }
  } else {
    const margin = budget - projectedFinishMin;
    if (margin <= 5) {
      suggestions.push(
        `Tight ${margin}m buffer before deadline—start "${items[0]?.name}" immediately and watch check-ins.`
      );
    }
  }

  return {
    feasible,
    hasCycle: false,
    windowMinutes: budget,
    startEpochMs,
    deadlineEpochMs: startEpochMs + budget * 60_000,
    projectedFinishMin,
    projectedFinishClock: formatOffsetClock(startEpochMs, projectedFinishMin),
    deadlineClock: formatOffsetClock(startEpochMs, budget),
    overrunMin,
    bufferMin: Math.max(0, budget - projectedFinishMin),
    sequentialMinutes,
    timeSavedMin,
    items,
    bottlenecks,
    suggestions,
  };
}
