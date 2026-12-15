'use client';
import { useEffect, useState } from 'react';
import { isoDay } from '../lib/progress';
import { uiSound, unlockSound } from '../lib/sound';

export default function StoryWidget({ progress, ready, level, difficultyLabel, onSaveStory }) {
  const todayIso = isoDay();
  const [storyBusy, setStoryBusy] = useState(false);
  const [storyOpen, setStoryOpen] = useState(true);
  const story = progress.story?.date === todayIso ? progress.story : null;

  async function fetchStory() {
    setStoryBusy(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'story',
          level,
          streak: progress.streak,
          doneCount: progress.done.length,
          difficultyLabel,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onSaveStory({ ...data, date: todayIso });
      }
    } catch {}
    setStoryBusy(false);
  }

  useEffect(() => {
    if (ready && !story && !storyBusy) {
      fetchStory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, todayIso]);

  return (
    <section className="panel story-widget">
      <div className="widget-head-row">
        <button
          type="button"
          className="widget-toggle-btn"
          onClick={() => setStoryOpen((v) => !v)}
        >
          <span className="element-pill">
            STORY MODE · CH.{story?.chapterNumber || Math.max(1, progress.streak + level)}
          </span>
          <strong>{story ? story.title : 'Writing Today’s Chapter…'}</strong>
        </button>
        <button
          type="button"
          className="btn-micro"
          onClick={() => {
            unlockSound();
            uiSound();
            fetchStory();
          }}
          disabled={storyBusy}
          title="Regenerate chapter"
        >
          {storyBusy ? '…' : '↻'}
        </button>
      </div>

      {storyOpen && story && (
        <div className="story-body">
          <p className="story-text">{story.text}</p>
          <div className="story-foot">
            <span>{story.mood}</span>
            <span>{story.simulated ? 'Offline Chronicle' : 'Gemini AI Chapter'}</span>
          </div>
        </div>
      )}
    </section>
  );
}
