// Morning Monsters - chore optimization engine. No DOM, no dependencies.
// Times are minutes since midnight.
// player: {id,name,awake,available,departAt,coins,xp}
// chore:  {id,name,type:'must'|'optional'|'auto',difficulty:'easy'|'medium'|'hard',
//          activeMin,waitMin,deps:[],playerId,resource,status,by,startedAt,doneAt}

const REWARDS = { easy: [10, 15], medium: [20, 30], hard: [30, 45] };
const clamp = x => Math.max(0, Math.min(1, x));
const active = c => c.activeMin || 1;
const wait = c => c.waitMin || 0;
const isOpen = c => !c.status || c.status === 'pending';

export function plan(state, now) {
  const { chores, players } = state;
  const byId = new Map(chores.map(c => [c.id, c]));
  const kids = id => chores.filter(c => (c.deps || []).includes(id));
  const deadline = Math.max(...players.map(p => p.departAt));

  // Longest chain of minutes that hangs off a chore (seen guards against cycles)
  const chain = (c, seen = new Set()) => {
    if (seen.has(c.id)) return 0;
    const next = new Set(seen).add(c.id);
    return active(c) + wait(c) + Math.max(0, ...kids(c.id).map(k => chain(k, next)));
  };
  const essential = (c, seen = new Set()) => {
    if (c.type !== 'optional') return true;
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return kids(c.id).some(k => essential(k, seen));
  };

  const freeAt = {};                     // player id -> next free minute
  players.filter(p => p.awake && p.available !== false).forEach(p => (freeAt[p.id] = now));
  const readyAt = new Map();             // chore id -> minute its result is ready
  const resAt = {};                      // resource -> next free minute

  for (const c of chores) {
    if (c.status === 'done' || c.status === 'skipped') readyAt.set(c.id, now);
    if (c.status === 'active' || c.status === 'waiting') {
      const handsEnd = c.status === 'active' ? Math.max(now, c.startedAt + active(c)) : now;
      const end = c.status === 'active'
        ? handsEnd + wait(c)
        : Math.max(now, c.waitStartedAt + wait(c));
      readyAt.set(c.id, end);
      if (c.resource) resAt[c.resource] = end;
      if (c.status === 'active' && c.by in freeAt) freeAt[c.by] = Math.max(freeAt[c.by], handsEnd);
    }
  }

  const schedule = [];
  const skip = [];
  let pending = chores.filter(isOpen);

  const place = (pool, optional) => {
    for (;;) {
      const options = [];
      for (const c of pool) {
        if (!pending.includes(c)) continue;
        if (!(c.deps || []).every(d => readyAt.has(d) || !byId.has(d))) continue;
        for (const p of players) {
          if (!(p.id in freeAt) || (c.playerId && c.playerId !== p.id)) continue;
          const start = Math.max(freeAt[p.id], resAt[c.resource] || 0,
            ...(c.deps || []).map(d => readyAt.get(d) || 0));
          const end = start + active(c);
          const finishAt = end + wait(c);
          if (optional && finishAt > p.departAt) continue;
          const left = Math.max(1, p.departAt - now);
          const P = essential(c) ? 1 : 0;
          const U = clamp(1 - (p.departAt - now - chain(c)) / 30);
          const D = clamp(kids(c.id).length / 3);
          const T = clamp(chain(c) / left);
          options.push({ c, p, start, end, finishAt, score: 40 * P + 25 * U + 20 * D + 15 * T });
        }
      }
      if (!options.length) return;
      // Earliest start first (no idle hands), then highest score
      options.sort((a, b) => a.start - b.start || b.score - a.score || a.finishAt - b.finishAt);
      const { c, p, start, end, finishAt, score } = options[0];
      schedule.push({ choreId: c.id, name: c.name, playerId: p.id, start, end, finishAt,
        score: Math.round(score), essential: essential(c), late: finishAt > p.departAt });
      freeAt[p.id] = end;
      readyAt.set(c.id, finishAt);
      if (c.resource) resAt[c.resource] = finishAt;
      pending = pending.filter(x => x !== c);
    }
  };

  place(pending.filter(c => essential(c)), false);
  place(pending.filter(c => !essential(c)), true);

  const unscheduled = [];
  for (const c of pending) {
    if (!essential(c)) { skip.push(c.id); continue; }
    const owner = players.find(p => p.id === c.playerId);
    const reason = owner && !owner.awake ? `waiting for ${owner.name} to wake up`
      : !Object.keys(freeAt).length ? 'nobody is available' : 'blocked by another chore';
    unscheduled.push({ choreId: c.id, name: c.name, reason });
  }

  const next = {};
  for (const id in freeAt) {
    const busy = chores.some(c => c.status === 'active' && c.by === id);
    next[id] = busy ? null : schedule.find(s => s.playerId === id && s.start <= now) || null;
  }

  const open = chores.filter(c => essential(c) && c.status !== 'done');
  const slacks = schedule.filter(s => s.essential)
    .map(s => players.find(p => p.id === s.playerId).departAt - s.finishAt);
  for (const c of open) {
    if (c.status === 'active' || c.status === 'waiting') {
      const who = players.find(p => p.id === c.by);
      slacks.push((who ? who.departAt : deadline) - readyAt.get(c.id));
    }
  }
  const slack = slacks.length ? Math.min(...slacks) : Infinity;
  const left = Math.max(0, deadline - now);

  let boss = 'safe';
  if (left === 0) boss = 'deadline';
  else if (open.length && (slack < 0 || left <= 5)) boss = 'critical';
  else if (slack < 5 || unscheduled.length) boss = 'warning';

  const tips = [];
  if (boss === 'warning' || boss === 'critical') {
    tips.push(`The boss is getting closer! ${left} min left, ${open.length} essential chores remain.`);
    if (chores.some(c => c.type === 'optional' && isOpen(c) && !essential(c)))
      tips.push('Skip optional chores for now.');
    for (const s of schedule.filter(x => x.late)) {
      const helper = players.find(p => p.id !== s.playerId && p.id in freeAt &&
        freeAt[p.id] + (s.finishAt - s.start) <= p.departAt);
      if (helper) tips.push(`Ask ${helper.name} to help with ${s.name}.`);
    }
    unscheduled.forEach(u => tips.push(`${u.name}: ${u.reason}.`));
  }

  return { schedule, next, skip, unscheduled, boss, tips, minutesLeft: left,
    won: open.length === 0, deadline };
}

// ---- Actions: each returns true if it changed the state ----

export function wake(state, playerId) {
  const p = state.players.find(x => x.id === playerId);
  if (!p || p.awake) return false;
  p.awake = true;
  return true;
}

export function start(state, choreId, playerId, now) {
  const c = state.chores.find(x => x.id === choreId);
  const p = state.players.find(x => x.id === playerId);
  if (!c || !p || !p.awake || !isOpen(c)) return false;
  if (c.playerId && c.playerId !== playerId) return false;
  const depsDone = (c.deps || []).every(d =>
    state.chores.every(x => x.id !== d || x.status === 'done' || x.status === 'skipped'));
  const clash = state.chores.some(x =>
    (x.status === 'active' && x.by === playerId) ||
    (c.resource && x.resource === c.resource && (x.status === 'active' || x.status === 'waiting')));
  if (!depsDone || clash) return false;
  Object.assign(c, { status: 'active', by: playerId, startedAt: now });
  return true;
}

export function finish(state, choreId, now) {
  const c = state.chores.find(x => x.id === choreId);
  if (!c) return false;
  if (c.status === 'active' && wait(c)) {
    Object.assign(c, { status: 'waiting', waitStartedAt: now });
    return true;
  }
  if (c.status === 'waiting' && now < c.waitStartedAt + wait(c)) return false;
  if (c.status !== 'active' && c.status !== 'waiting') return false;
  Object.assign(c, { status: 'done', doneAt: now });
  const p = state.players.find(x => x.id === c.by);
  const [coins, xp] = REWARDS[c.difficulty] || REWARDS.easy;
  p.coins = (p.coins || 0) + coins;
  p.xp = (p.xp || 0) + xp;
  return true;
}
