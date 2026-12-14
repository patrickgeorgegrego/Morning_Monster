'use client';
import { useState } from 'react';
import { ChestSvg } from './Artwork';
import { DAILY_REWARD_DAYS } from '../lib/gameData';
import { canClaimDailyChest, isoDay } from '../lib/progress';
import { chestSound, missSound, unlockSound } from '../lib/sound';

export default function DailyChestModal({ progress, onClaim, onClose }) {
  const claimable = canClaimDailyChest(progress);
  const [openedReward, setOpenedReward] = useState(
    !claimable && progress.dailyReward?.lastClaimDate === isoDay()
      ? progress.dailyReward.lastReward
      : null
  );
  const [animating, setAnimating] = useState(false);

  const currentStreakDay = progress.dailyReward?.streakDay || 0;
  const nextDayPreview = claimable ? (currentStreakDay % 7) + 1 : currentStreakDay;

  function handleOpen() {
    if (!claimable || animating) {
      missSound();
      return;
    }
    unlockSound();
    setAnimating(true);
    setTimeout(() => {
      const res = onClaim();
      setAnimating(false);
      if (res?.ok) {
        chestSound();
        setOpenedReward(res.reward);
      }
    }, 520);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Daily Reward Chest">
      <div className="modal-card chest-modal">
        <div className="modal-head">
          <div>
            <span className="element-pill">7-DAY DAWN TRIBUTE</span>
            <h3>Daily Reward Chest</h3>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className={`chest-stage ${animating ? 'shaking' : ''} ${openedReward ? 'opened' : ''}`}>
          <ChestSvg opened={Boolean(openedReward)} ready={claimable} />
          {openedReward ? (
            <div className="chest-loot-banner">
              <strong>Day {openedReward.day} — {openedReward.label}!</strong>
              <div className="chest-loot-pills">
                <span className="xp-pill">+{openedReward.coins} 🪙</span>
                <span className="xp-pill">+{openedReward.xp} XP</span>
                {openedReward.bonusItem && (
                  <span className="slain-pill">
                    {openedReward.bonusItem.icon} {openedReward.bonusItem.name}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="chest-prompt">
              Day {nextDayPreview} Chest is waiting! Claim once per calendar day.
            </p>
          )}
        </div>

        <div className="chest-days-grid">
          {DAILY_REWARD_DAYS.map((d) => {
            const claimedThisCycle = claimable
              ? d.day <= currentStreakDay
              : d.day <= currentStreakDay;
            const isNext = claimable && d.day === nextDayPreview;
            return (
              <div
                key={d.day}
                className={`chest-day-cell ${claimedThisCycle ? 'claimed' : ''} ${isNext ? 'next' : ''}`}
              >
                <small>D{d.day}</small>
                <span>{d.bonusType ? '🎁' : '🪙'}</span>
                <strong>{d.coins}</strong>
              </div>
            );
          })}
        </div>

        {claimable ? (
          <button
            type="button"
            className="cta-primary"
            onClick={handleOpen}
            disabled={animating}
          >
            {animating ? 'OPENING CHEST…' : 'Open Daily Chest'}
          </button>
        ) : (
          <button type="button" className="cta-secondary" onClick={onClose}>
            Claimed Today · Return Tomorrow
          </button>
        )}
      </div>
    </div>
  );
}
