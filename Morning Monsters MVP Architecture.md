# Morning Monsters: MVP Architecture

4-hour hackathon build · 14 December 2026

## Scope and assumptions

The prototype is plain HTML, CSS and JavaScript. The MVP runs as one page on one device, with a player switcher standing in for multiple phones. No backend, real authentication or AI photo checking.

**Done means:** demo entry → plan → alarm → raid → defeat monsters → boss outcome → results.

## Architecture

```
index.html   all screens as <section id="screen-...">
styles.css
js/
  engine.js  scheduler and chore actions (pure, no DOM)
  store.js   state, save/load, subscribe
  clock.js   normal and demo time, pause
  ui.js      render functions and click handlers
  seed.js    sample household
```

Data flows one way: click → engine action → store saves → `plan(state, now)` → render. The clock calls the same render once per tick. Screens never calculate schedules themselves.

## Data model

| Object | Fields |
| --- | --- |
| state | players, chores, screen, demo, result, history |
| player | id, name, awake, available, wakeAt, departAt, coins, xp, streak |
| chore | id, name, monster, type (must, optional, auto), difficulty, activeMin, waitMin, deps, playerId (empty = anyone), resource, needsPhoto |
| chore progress | status (pending, active, waiting, done, skipped), by, startedAt, doneAt |

All times are minutes since midnight. Photos stay in memory only, because they quickly fill browser storage.

## Chore optimization engine

1. Ignore players who are asleep or unavailable.
2. Take chores whose dependencies are done or already scheduled.
3. Give each chore to the player who can start it earliest, respecting fixed assignments and shared resources.
4. Among chores that can start at the same time, pick the highest score: 40P + 25U + 20D + 15T.
5. Schedule all essential chores first. Optional chores are added only if they finish before that player leaves.
6. Recalculate after every action. Active and completed chores are never moved.

An optional chore that an essential one depends on is treated as essential. Background waiting time does not occupy the player.

| Boss state | Rule |
| --- | --- |
| Safe | Every essential chore has at least 5 minutes of slack |
| Warning | Under 5 minutes of slack, or an essential chore has nobody to do it |
| Critical | An essential chore will finish late, or 5 minutes or less remain with work left |
| Deadline | Time is up: win if all essential chores are done |

## Screens to wire up

| Screen | Needs | Priority |
| --- | --- | --- |
| Landing | Demo entry button | P0 |
| Planner | Add, remove, assign, type, minutes, departure | P0 |
| Alarm | I'm Awake, snooze | P0 |
| Raid | Boss position, countdown, next action per player, monster cards | P0 |
| Monster details | Before/after file inputs or Complete button | P0 |
| Results | Win or loss, coins, XP, estimated vs actual, Plan Tomorrow | P0 |
| Household, profile, history | Static or a simple list | P2 |

## Rules to settle now

- **Deadlines:** each chore is checked against its player's departure. The shared boss arrives at the latest departure.
- **Demo speed:** 1 second = 1 minute. Use a window of about 90 minutes and pause the clock while the photo dialog is open.
- **Boss position:** `progress = (now - raidStart) / (deadline - raidStart)`, clamped from 0 to 1. Chore completion does not move it.
- **Rewards:** Easy 10 coins and 15 XP, Medium 20 and 30, Hard 30 and 45. Award once, when a chore becomes done.

## Wiring the engine

```js
import { plan, wake, start, finish } from './engine.js';
wake(state, 'a');
const p = plan(state, now);
p.next.a;      // next chore for player a
p.boss;        // safe | warning | critical | deadline
p.tips;        // messages for the raid screen
start(state, p.next.a.choreId, 'a', now);
finish(state, p.next.a.choreId, now); // background: first call starts the wait
```

For background chores, call `start`, then `finish` when the player taps I Started It, then `finish` again to confirm once the wait is over.

## Four-hour plan

| Time | Logic owner | UI owner |
| --- | --- | --- |
| 0:00–0:30 | Store, seed data | Section switching |
| 0:30–1:30 | Plug in engine, clock | Planner, alarm |
| 1:30–2:30 | Actions, rewards | Raid screen, monster dialog |
| 2:30–3:15 | Results, Plan Tomorrow | Boss animation, warnings |
| 3:15–4:00 | Feature freeze, bug fixes | Rehearse demo twice |

If behind, cut in this order: history, household invites, custom avatars, Plan Tomorrow, photo previews.

## Demo script (2 to 3 minutes)

1. Open demo mode and show the preloaded plan.
2. Alarm rings after 5 seconds; wake one player, then another, and show the schedule change.
3. Start the washing machine and do another chore while it runs.
4. Defeat one monster with photos.
5. Let time run low and show the skip suggestion.
6. Finish the essentials and show the results.
