import { CHORES } from '../../../lib/chores';
import { callGeminiJson } from '../../../lib/gemini';
import { buildParallelSchedule } from '../../../lib/timeCombo';
import { optimizeHouseholdRoutine } from '../../../lib/householdOptimizer';

const ACCESSORY_IDS = [
  'sock_ears',
  'pillow_crown',
  'mug_hat',
  'spoon_wand',
  'cable_tangle',
  'bubble_aura',
  'dry_cracks',
  'wrapper_horns',
];

function sanitizeAccessories(list, fallback) {
  if (!Array.isArray(list)) return fallback;
  const valid = list.filter((id) => ACCESSORY_IDS.includes(id));
  return valid.length ? [...new Set(valid)].slice(0, 3) : fallback;
}

function buildSimulatedBefore(chore, hpMultiplier) {
  const messLevel = 5 + (chore.id.length % 4); // 5..8
  const maxHp = Math.round((70 + messLevel * 7) * hpMultiplier);
  return {
    messLevel,
    maxHp,
    messItems: chore.defaultMess,
    accessories: chore.defaultAccessories,
    messSummary: `Mess scan locked: ${chore.defaultMess.join(', ')} fueling ${chore.monster}!`,
    voices: chore.defaultVoices,
    simulated: true,
  };
}

function buildSimulatedStory({ level, streak, doneCount, dateStr }) {
  const chapters = [
    {
      title: 'The Dawn Breach',
      mood: 'EMBER DAWN',
      text: `At sunrise on ${dateStr}, the Mist of Snooze crept across the floor. Armed at Level ${level}${streak > 0 ? ` with a ${streak}-day flame` : ''}, you step into the arena to banish today's household fiends.`,
    },
    {
      title: 'Citadel of Unfolded Linen',
      mood: 'ARCANE TIDE',
      text: `Rumors echo from the kitchen sink to the bedroom pillows—the bosses have braided stray socks into armor. Strike fast before the morning clock steals your bonus loot.`,
    },
    {
      title: 'Echoes of the Tidy Blade',
      mood: 'SOLAR SURGE',
      text: `Your ${streak || 1}-day streak burns brighter than yesterday's espresso. Six monsters stand between you and total morning clarity—${doneCount} already fallen, the rest trembling.`,
    },
  ];
  const pick = chapters[(level + streak + new Date().getDate()) % chapters.length];
  return {
    chapterNumber: Math.max(1, streak + level),
    title: pick.title,
    mood: pick.mood,
    text: pick.text,
    simulated: true,
  };
}

function buildSimulatedPlan({ minutes, energy, doneIds, selectedIds, customDurations }) {
  const schedule = buildParallelSchedule({
    availableMinutes: minutes,
    energy,
    selectedIds: Array.isArray(selectedIds) && selectedIds.length ? selectedIds : [],
    customDurations: customDurations || {},
    doneIds,
  });
  return { ...schedule, simulated: true };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'before') {
      const chore = CHORES.find((c) => c.id === body.choreId);
      const hpMultiplier = Math.max(0.8, Math.min(1.8, Number(body.hpMultiplier) || 1));
      if (!chore || !body.before) {
        return Response.json({ error: 'Missing chore or before photo' }, { status: 400 });
      }

      const prompt = `You are the game director for "Morning Raid", a chore RPG.
Inspect this BEFORE photo for the chore "${chore.name}" (Boss: ${chore.monster}).
1. Rate how messy/unfinished it looks from 1 (barely messy) to 10 (total chaos).
2. List 2 to 4 concrete messy objects/issues you actually see in the photo (short phrases like "tangled duvet", "sock on floor", "dirty mug", "crooked pillow").
3. Pick 2 or 3 visual monster accessory IDs from ONLY this list that match the mess in the photo:
   ${ACCESSORY_IDS.join(', ')}
   (e.g., sock_ears if socks/clothes, pillow_crown if pillows/bedding, mug_hat if mugs/cups, spoon_wand if utensils/dishes, cable_tangle if cords/messy bag, bubble_aura if sink/water, dry_cracks if dry plant/soil, wrapper_horns if clutter/wrappers).
4. Write 1 crisp summary line ("messSummary") and 3 short playful monster voice lines ("voices") teasing the player about their specific mess in the photo.

Reply ONLY in JSON:
{
  "messLevel": 1-10,
  "messItems": ["item1", "item2"],
  "accessories": ["sock_ears", "pillow_crown"],
  "messSummary": "string",
  "voices": ["line1", "line2", "line3"]
}`;

      const res = await callGeminiJson({ prompt, images: [body.before] });
      if (res.simulated) {
        return Response.json(buildSimulatedBefore(chore, hpMultiplier));
      }

      const out = res.data || {};
      const messLevel = Math.max(1, Math.min(10, Math.round(Number(out.messLevel) || 5)));
      const maxHp = Math.round((70 + messLevel * 7) * hpMultiplier);
      return Response.json({
        messLevel,
        maxHp,
        messItems:
          Array.isArray(out.messItems) && out.messItems.length
            ? out.messItems.slice(0, 4).map(String)
            : chore.defaultMess,
        accessories: sanitizeAccessories(out.accessories, chore.defaultAccessories),
        messSummary: String(out.messSummary || `${chore.monster} absorbs your morning mess!`),
        voices:
          Array.isArray(out.voices) && out.voices.length
            ? out.voices.slice(0, 4).map(String)
            : chore.defaultVoices,
        simulated: false,
      });
    }

    if (action === 'story') {
      const level = Number(body.level) || 1;
      const streak = Number(body.streak) || 0;
      const doneCount = Number(body.doneCount) || 0;
      const difficultyLabel = String(body.difficultyLabel || 'RECRUIT');
      const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

      const prompt = `Write a short, punchy RPG morning story chapter for "Morning Raid" (where household chores are monsters).
Player state: Date=${dateStr}, Level=${level}, Streak=${streak} days, Difficulty=${difficultyLabel}, Bosses defeated today=${doneCount}/${CHORES.length}.
Reply ONLY in JSON:
{
  "chapterNumber": ${Math.max(1, streak + level)},
  "title": "3-5 word epic chapter title",
  "mood": "2-word atmosphere tag in CAPS e.g. EMBER DAWN",
  "text": "2-3 vivid sentences setting today's morning quest scene."
}`;

      const res = await callGeminiJson({ prompt });
      if (res.simulated) {
        return Response.json(buildSimulatedStory({ level, streak, doneCount, dateStr }));
      }
      const out = res.data || {};
      return Response.json({
        chapterNumber: Number(out.chapterNumber) || Math.max(1, streak + level),
        title: String(out.title || 'Dawn of the Raid'),
        mood: String(out.mood || 'EMBER DAWN').toUpperCase(),
        text: String(out.text || ''),
        simulated: false,
      });
    }

    if (action === 'plan') {
      const minutes = Math.max(5, Math.min(180, Number(body.minutes) || 30));
      const energy = ['low', 'normal', 'turbo'].includes(body.energy) ? body.energy : 'normal';
      const doneIds = Array.isArray(body.doneIds) ? body.doneIds : [];
      const userSelectedIds = Array.isArray(body.selectedIds) ? body.selectedIds : [];
      const customDurations = body.customDurations && typeof body.customDurations === 'object' ? body.customDurations : {};

      const schedule = buildParallelSchedule({
        availableMinutes: minutes,
        energy,
        selectedIds: userSelectedIds,
        customDurations,
        doneIds,
      });

      if (schedule.timeline.length === 0) {
        return Response.json({
          ...schedule,
          note: 'All selected bosses are already slain today or do not fit in this window!',
          simulated: false,
        });
      }

      const timelineText = schedule.timeline
        .map(
          (t) =>
            `- ${String(t.startMin).padStart(2, '0')}:00–${String(t.endMin).padStart(2, '0')}:00 [${t.taskType.toUpperCase()}] ${t.name} (${t.durationMin}m)`
        )
        .join('\n');

      const prompt = `You are an AI morning routine strategist for Morning Raid ("Time Combo" parallel chore optimizer).
The user has ${minutes} minutes available and energy level "${energy}".
Parallel timeline computed (time saved vs sequential: ${schedule.timeSavedMinutes}m):
${timelineText}

Write one crisp tactical sentence ("note") motivating the player on how this parallel schedule saves time and respects safety.
Reply ONLY in JSON:
{
  "note": "string"
}`;

      const res = await callGeminiJson({ prompt });
      if (res.simulated) {
        return Response.json({ ...schedule, simulated: true });
      }

      const out = res.data || {};
      return Response.json({
        ...schedule,
        note: String(out.note || schedule.note),
        simulated: false,
      });
    }

    if (action === 'household') {
      const tasks = Array.isArray(body.tasks) ? body.tasks : [];
      const members = Array.isArray(body.members) ? body.members : [];
      const windowMinutes = Math.max(10, Math.min(360, Number(body.windowMinutes) || 60));
      const startEpochMs = Number(body.startEpochMs) || Date.now();

      const schedule = optimizeHouseholdRoutine({
        tasks,
        members,
        windowMinutes,
        startEpochMs,
        currentOffsetMin: 0,
      });

      const defaultNote = schedule.feasible
        ? `All ${schedule.items.length} household tasks finish at ${schedule.projectedFinishClock} (${schedule.bufferMin}m before deadline, saving ${schedule.timeSavedMin}m)!`
        : `Deadline warning: schedule runs ${schedule.overrunMin}m over (${schedule.projectedFinishClock} vs ${schedule.deadlineClock}). See bottleneck suggestions below.`;

      const summaryLines = schedule.items
        .map((it) => `- ${it.startClock}-${it.endClock} [${it.memberName}] ${it.name} (${it.durationMin}m, ${it.attentionType})`)
        .join('\n');

      const prompt = `You are a practical household routine strategist for Morning Raid.
Deadline window: ${windowMinutes} minutes. Feasible: ${schedule.feasible}. Time saved via parallelism: ${schedule.timeSavedMin}m.
Schedule:
${summaryLines}
Bottlenecks: ${schedule.bottlenecks.join(' | ') || 'None'}

Write one crisp, practical 1-sentence coordination note ("note") for the household.
Reply ONLY in JSON: { "note": "string" }`;

      const res = await callGeminiJson({ prompt });
      if (res.simulated) {
        return Response.json({ schedule, note: defaultNote, simulated: true });
      }
      const out = res.data || {};
      return Response.json({
        schedule,
        note: String(out.note || defaultNote),
        simulated: false,
      });
    }

    return Response.json({ error: 'Unknown AI action' }, { status: 400 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e.message || 'AI route failed' }, { status: 502 });
  }
}
