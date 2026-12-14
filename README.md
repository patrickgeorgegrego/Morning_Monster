# Morning Raid

Turns morning chores into monster battles.

## Run
1. Install Node.js 20.9 or newer.
2. `npm install`, then `npm run dev`
3. Open http://localhost:3000

## Real AI checks
Copy `.env.example` to `.env.local`, add your Gemini API key and restart.
Without a key, the score is simulated (always 90) and the app says so.

## Put it on your phone
Push to GitHub, import into Vercel, add `GEMINI_API_KEY` in the project's
environment variables, then open the Vercel link on your phone.

## Where things are
- `lib/chores.js`     chores, monsters, win score, bonus time
- `app/page.js`       home screen
- `app/Quest.js`      battle screen
- `app/Alarm.js`      monster alarm
- `app/api/check/`    AI photo check
- `lib/progress.js`   XP and streak (saved on the phone)

## Limits
- The alarm rings only while the app is open on screen.
- The camera button may allow gallery photos on some devices.
- The check route has no rate limit, so don't share the link widely.
