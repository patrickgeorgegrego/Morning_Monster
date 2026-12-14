import { CHORES, WIN_SCORE } from '../../../lib/chores';
import { callGeminiJson } from '../../../lib/gemini';

// Runs on the server, so the API key never reaches the phone.
export async function POST(request) {
  const body = await request.json();
  const { before, after, choreId, choreMeta, demoStage } = body;
  const chore = CHORES.find((c) => c.id === choreId) || (choreMeta?.id ? choreMeta : null);
  if (!chore || !before || !after) {
    return Response.json({ error: 'Missing chore or photo' }, { status: 400 });
  }

  const maxHp = Math.max(50, Math.min(250, Number(body.maxHp) || 100));
  const winScore = Math.max(50, Math.min(98, Number(body.winScore) || WIN_SCORE));
  const messItems = Array.isArray(body.messItems) ? body.messItems.join(', ') : '';

  if (before === after) {
    return Response.json({
      same_spot: true,
      score: 0,
      damage: 0,
      comment: 'That is the same photo twice. Nice try.',
      coach_tip: 'Actually complete the chore and snap a fresh AFTER photo.',
      remaining_tasks: [`Finish: ${chore.name}`],
      diary_entry: null,
    });
  }

  const prompt = `You are the battle judge, AI coach, and monster narrator for "Morning Raid".
The first photo is BEFORE a chore, the second is AFTER.
Chore: ${chore.name} (counts as complete when ${chore.done}).
Boss: ${chore.monster} (Max HP: ${maxHp}). Win threshold score: ${winScore}/100.
Detected mess in BEFORE photo: ${messItems || 'general morning mess'}.

Evaluate the AFTER photo:
1. "same_spot": true or false (is the second photo the same room/area/object?).
2. "score": 0-100 (how completely the chore was finished in the AFTER photo).
3. "comment": one funny RPG battle reaction line.
4. "coach_tip": specific coaching advice telling the player exactly what is still crooked/left to fix (e.g., "Straighten the crooked pillow on the left"), or praising the clean finish if score >= ${winScore}.
5. "remaining_tasks": array of 0-3 short actionable items still undone (empty [] if score >= ${winScore} and same_spot is true).
6. "diary_entry": if same_spot is true and score >= ${winScore}, write a funny 2-sentence grumpy diary complaint from ${chore.monster}'s POV about how the player defeated it and ruined its cozy mess; otherwise null.

Reply ONLY in JSON:
{
  "same_spot": true,
  "score": 0,
  "comment": "string",
  "coach_tip": "string",
  "remaining_tasks": ["item1"],
  "diary_entry": "string or null"
}`;

  try {
    const res = await callGeminiJson({ prompt, images: [before, after] });
    if (res.simulated) {
      // Allow live hackathon demos to showcase the AI Coach catching partial work!
      if (demoStage === 'partial') {
        const score = Math.max(45, winScore - 18);
        const damage = Math.round((score / 100) * maxHp);
        return Response.json({
          same_spot: true,
          score,
          damage,
          comment: `${chore.monster} staggered, but spotted an unfinished corner!`,
          coach_tip: `Almost there! Straighten the crooked item on the right to land a finishing blow on ${chore.monster}.`,
          remaining_tasks: [
            `Fix crooked corner on ${chore.name.toLowerCase()}`,
            'Tuck/clear the final stray item and snap again',
          ],
          diary_entry: null,
          simulated: true,
        });
      }

      const score = 92;
      const damage = Math.round((score / 100) * maxHp);
      return Response.json({
        same_spot: true,
        score,
        damage,
        comment: 'Simulated strike! Add GEMINI_API_KEY in .env.local for live photo judging.',
        coach_tip: `Clean sweep on ${chore.name.toLowerCase()} — zero crooked corners left!`,
        remaining_tasks: [],
        diary_entry:
          chore.defaultDiary ||
          `Dear Diary: Defeated at ${chore.name.toLowerCase()} in record time. Unacceptable.`,
        simulated: true,
      });
    }

    const out = res.data || {};
    const sameSpot = out.same_spot === true;
    const score = Math.max(0, Math.min(100, Math.round(Number(out.score) || 0)));
    const won = sameSpot && score >= winScore;
    const damage = sameSpot ? Math.round((score / 100) * maxHp) : 0;

    return Response.json({
      same_spot: sameSpot,
      score,
      damage,
      comment: String(out.comment || ''),
      coach_tip: String(
        out.coach_tip ||
          (won
            ? 'Spotless finish! Ready for the next boss.'
            : 'Check the corners and snap another angle.')
      ),
      remaining_tasks: won
        ? []
        : Array.isArray(out.remaining_tasks)
          ? out.remaining_tasks.slice(0, 3).map(String)
          : [],
      diary_entry: won ? String(out.diary_entry || chore.defaultDiary || '') : null,
      simulated: false,
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e.message }, { status: 502 });
  }
}
