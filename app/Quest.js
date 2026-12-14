'use client';
import { useEffect, useRef, useState } from 'react';
import BossVisual from './BossVisual';
import Camera from './Camera';
import MessOverlay, { ACCESSORY_META } from './MessOverlay';
import { generateDemoPhoto } from '../lib/demoPhotos';
import { PetIllustration } from './Artwork';
import { PETS } from '../lib/gameData';
import { getPetStage } from '../lib/progress';
import { coinSound, critSound, hitSound, missSound, uiSound, winSound } from '../lib/sound';

export default function Quest({
  chore,
  difficulty,
  gearBonuses,
  combo = 0,
  soundOff,
  activePetId,
  activePetState,
  equippedVictory = 'vfx_classic',
  activeBooster = null,
  onBefore,
  onWin,
  onFail,
  onExit,
}) {
  const effectiveWinScore = Math.max(60, difficulty.winScore - (gearBonuses?.thresholdReduction || 0));
  const totalSeconds = difficulty.questSeconds + (gearBonuses?.extraSeconds || 0);
  const comboMultiplier = Math.min(1.6, 1 + combo * 0.15);

  const [before, setBefore] = useState(null);
  const [after, setAfter] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [scanningBefore, setScanningBefore] = useState(false);

  const baseHp = Math.round(100 * difficulty.hpMultiplier);
  const [maxHp, setMaxHp] = useState(baseHp);
  const [messLevel, setMessLevel] = useState(null);
  const [messItems, setMessItems] = useState([]);
  const [accessories, setAccessories] = useState([]);
  const [messSummary, setMessSummary] = useState('');
  const [voices, setVoices] = useState(chore.defaultVoices || []);
  const [voiceIdx, setVoiceIdx] = useState(0);
  const [voiceOn, setVoiceOn] = useState(true);

  const [left, setLeft] = useState(totalSeconds);
  const [earned, setEarned] = useState(0);
  const [rewardInfo, setRewardInfo] = useState(null);
  const [isCrit, setIsCrit] = useState(false);
  const [battleBanner, setBattleBanner] = useState('');
  const [strikeKey, setStrikeKey] = useState(0);
  const startedAtRef = useRef(null);
  const winClaimedRef = useRef(false);

  const won = Boolean(result?.same_spot && result.score >= effectiveWinScore);
  const survived = Boolean(result && !won);
  const damage = result?.same_spot
    ? (result.damage ?? Math.round((result.score / 100) * maxHp))
    : 0;
  const remainingHp = won ? 0 : Math.max(damage > 0 ? 1 : maxHp, maxHp - damage);
  const hpPct = maxHp > 0 ? Math.round((remainingHp / maxHp) * 100) : 100;

  const petDef = activePetId ? PETS.find((p) => p.id === activePetId) : null;
  const petStage = petDef ? getPetStage(petDef, activePetState) : null;

  function speakLine(text) {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      !voiceOn ||
      soundOff ||
      !text
    ) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.pitch = 0.72;
      utter.rate = 1.04;
      utter.volume = 0.8;
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    };
  }, []);

  useEffect(() => {
    if (!before || won) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(
      () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))),
      250
    );
    return () => clearInterval(id);
  }, [before, won]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!before || won || !voices.length) return;
    const id = setInterval(() => {
      setVoiceIdx((i) => {
        const next = (i + 1) % voices.length;
        speakLine(voices[next]);
        return next;
      });
    }, 12000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [before, won, voices, voiceOn, soundOff]);

  async function handleBeforePhoto(photo) {
    setBefore(photo);
    startedAtRef.current = Date.now();
    onBefore();
    setScanningBefore(true);
    setError('');
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'before',
          before: photo,
          choreId: chore.id,
          choreMeta: chore,
          hpMultiplier: difficulty.hpMultiplier,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMaxHp(data.maxHp || baseHp);
        setMessLevel(data.messLevel || 5);
        setMessItems(data.messItems || chore.defaultMess || []);
        setAccessories(data.accessories || chore.defaultAccessories || []);
        setMessSummary(data.messSummary || '');
        const nextVoices = data.voices?.length ? data.voices : chore.defaultVoices || [];
        setVoices(nextVoices);
        setVoiceIdx(0);
        speakLine(nextVoices[0]);
      }
    } catch {
      setAccessories(chore.defaultAccessories || []);
      setMessItems(chore.defaultMess || []);
    }
    setScanningBefore(false);
  }

  async function check(photo, demoStage = null) {
    setAfter(photo);
    setBusy(true);
    setError('');
    setResult(null);
    setIsCrit(false);
    setBattleBanner('');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          before,
          after: photo,
          choreId: chore.id,
          choreMeta: chore,
          maxHp,
          winScore: effectiveWinScore,
          messItems,
          difficultyLabel: difficulty.label,
          demoStage,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      if (data.same_spot && data.score > 0) setStrikeKey((k) => k + 1);

      if (data.same_spot && data.score >= effectiveWinScore) {
        const baseXp = left > 0 ? 150 : 100;
        const xp = Math.round(
          baseXp * difficulty.xpMultiplier * (gearBonuses?.xpMultiplier || 1) * comboMultiplier
        );
        const durationSec = startedAtRef.current
          ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
          : null;
        const crit = data.score >= 92 || (durationSec !== null && durationSec <= 120);
        setIsCrit(crit);
        setBattleBanner(
          crit
            ? chore.battleMessages?.onCrit || 'CRITICAL HIT! Boss obliterated!'
            : chore.battleMessages?.onVictory || `${chore.monster} vanquished!`
        );
        setEarned(xp);
        if (crit) {
          critSound();
        } else {
          winSound();
        }
        setTimeout(coinSound, 260);

        if (!winClaimedRef.current) {
          winClaimedRef.current = true;
          const events = onWin(xp, {
            durationSec,
            score: data.score,
            damage: data.damage ?? maxHp,
            diaryEntry: data.diary_entry || chore.defaultDiary,
            simulated: data.simulated,
          });
          setRewardInfo(events || { xpEarned: xp, coinsEarned: chore.coinReward || 20 });
        }
      } else if (data.same_spot && data.score > 0) {
        hitSound();
        setBattleBanner(chore.battleMessages?.onHit || 'Direct hit, but the boss holds on!');
        onFail();
      } else {
        missSound();
        setBattleBanner(chore.battleMessages?.onDefeat || `${chore.monster} dodged your strike!`);
        onFail();
      }
    } catch (e) {
      setError(`Check failed: ${e.message}. Take the photo again.`);
    }
    setBusy(false);
  }

  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const bonusPct = Math.max(0, Math.min(100, (left / totalSeconds) * 100));
  const currentVoice = voices[voiceIdx % voices.length];

  return (
    <div
      className="battle-shell"
      style={{ '--boss-accent': chore.accent, '--boss-glow': chore.glow }}
    >
      <div className="battle-nav">
        <button
          type="button"
          className="btn-retreat"
          onClick={() => {
            uiSound();
            onExit();
          }}
          disabled={busy || scanningBefore}
        >
          ← Retreat
        </button>

        <div className="nav-right-pills">
          {combo > 0 && (
            <span className="combo-pill" title="Session Raid Combo">
              ⚡ {comboMultiplier.toFixed(2).replace(/\.00$/, '')}x
            </span>
          )}
          <button
            type="button"
            className="btn-micro"
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
              } else if (next && currentVoice) {
                speakLine(currentVoice);
              }
            }}
            title="Toggle Monster Voice"
          >
            {voiceOn ? '🗣️ VOICE' : '🤫 MUTE'}
          </button>

          <div
            className={`bonus-timer-pill ${
              left === 0 ? 'expired' : left <= 60 ? 'urgent' : ''
            }`}
          >
            <span>{won ? 'FINAL' : left > 0 ? 'BONUS' : 'OVER'}</span>
            <strong>{clock}</strong>
          </div>
        </div>
      </div>

      <section
        className={`arena-stage ${damage > 0 && !won ? 'hit' : ''} ${
          survived ? 'boss-survived' : ''
        } ${won ? `victory-stage ${equippedVictory}` : ''} ${isCrit ? 'crit-flash' : ''}`}
      >
        <div className="arena-header">
          <div className="boss-title-block">
            <div className="boss-tags">
              <span className="element-pill">{chore.element}</span>
              <span className="rank-tag">
                {chore.rank} · {difficulty.label}
              </span>
              <span className="coin-mini-pill">🪙 {chore.coinReward}</span>
            </div>
            <h2>{won ? `${chore.monster} Defeated!` : chore.monster}</h2>
          </div>
          <span className="boss-objective-badge">{chore.name}</span>
        </div>

        {before && !won && currentVoice && (
          <button
            type="button"
            className="monster-speech-bubble"
            onClick={() => {
              const next = (voiceIdx + 1) % voices.length;
              setVoiceIdx(next);
              speakLine(voices[next]);
            }}
            title="Tap to hear next taunt"
          >
            <span className="speech-speaker">👹 {chore.monster}:</span> “{currentVoice}”
          </button>
        )}

        {/* Boss-Specific Battle Message */}
        {battleBanner && (
          <div className={`battle-log-banner ${won ? 'win' : survived ? 'fail' : ''}`}>
            {isCrit && <span className="crit-tag">⚡ CRIT!</span>}
            <span>{battleBanner}</span>
          </div>
        )}

        <div className={`boss-visual-wrap ${won ? 'dead' : damage > 0 ? 'hit' : ''} ${survived ? 'defeat-taunt' : ''}`}>
          <svg className="sigil-ring" viewBox="0 0 220 220" fill="none" aria-hidden="true">
            <circle
              cx="110"
              cy="110"
              r="104"
              stroke={chore.accent}
              strokeWidth="1.2"
              strokeDasharray="10 8 2 8"
            />
            <circle cx="110" cy="6" r="3" fill={chore.accent} />
            <circle cx="110" cy="214" r="3" fill={chore.accent} />
          </svg>
          <svg className="sigil-ring-inner" viewBox="0 0 180 180" fill="none" aria-hidden="true">
            <circle
              cx="90"
              cy="90"
              r="84"
              stroke="#ffffff"
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="4 10"
            />
          </svg>

          <BossVisual chore={chore} className="boss-portrait" />

          {!won && <MessOverlay accessories={accessories} accent={chore.accent} />}

          {/* Active Companion Pet cheering in the arena */}
          {petDef && petStage && (
            <div className={`arena-pet-companion ${won ? 'cheering' : ''}`} title={`${petDef.name} cheering you on!`}>
              <PetIllustration
                petId={petDef.id}
                stageIndex={petStage.stageIndex}
                accessory={activePetState?.accessory}
                size={48}
              />
            </div>
          )}

          {strikeKey > 0 && (
            <svg
              key={`slash-${strikeKey}`}
              className={`slash-vfx ${isCrit ? 'crit' : ''}`}
              viewBox="0 0 200 200"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M28 164 C74 108, 118 66, 174 28"
                stroke={isCrit ? '#fde047' : '#fff7ed'}
                strokeWidth={isCrit ? '9' : '7'}
                strokeLinecap="round"
              />
              {isCrit && (
                <path
                  d="M36 36 C84 82, 124 122, 168 168"
                  stroke="#ff476f"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              )}
              <path
                d="M28 164 C74 108, 118 66, 174 28"
                stroke={chore.accent}
                strokeWidth="14"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />
            </svg>
          )}

          {strikeKey > 0 && damage > 0 && (
            <div key={`dmg-${strikeKey}`} className={`damage-pop ${isCrit ? 'crit' : ''}`}>
              {isCrit ? `CRIT -${damage}!` : `-${damage} DMG!`}
            </div>
          )}

          {won && (
            <div className={`slain-banner-overlay ${equippedVictory}`}>
              {equippedVictory === 'vfx_meteor'
                ? '☄️ METEOR VANQUISH'
                : equippedVictory === 'vfx_nova'
                  ? '💠 EMERALD NOVA'
                  : equippedVictory === 'vfx_supernova'
                    ? '🌠 SUPERNOVA CLEAR'
                    : 'BOSS VANQUISHED'}
            </div>
          )}
        </div>

        {/* Victory Coin & XP Pop Burst */}
        {won && rewardInfo && (
          <div className="victory-loot-burst" role="status">
            <span className="loot-pop xp">+{rewardInfo.xpEarned} XP</span>
            <span className="loot-pop coin">+{rewardInfo.coinsEarned} 🪙</span>
            {rewardInfo.petXpEarned > 0 && (
              <span className="loot-pop pet">+{rewardInfo.petXpEarned} PET XP</span>
            )}
          </div>
        )}

        {accessories.length > 0 && !won && (
          <div className="mess-traits-row">
            {accessories.map((acc) => (
              <span key={acc} className="mess-trait-chip">
                {ACCESSORY_META[acc]?.icon || '✨'} {ACCESSORY_META[acc]?.label || acc}
              </span>
            ))}
          </div>
        )}

        <div className="hp-panel">
          <div className="hp-meta">
            <strong>BOSS HP {messLevel ? `(MESS ${messLevel}/10)` : ''}</strong>
            <span>
              {remainingHp} / {maxHp}
            </span>
          </div>
          <div className="hp-bar-outer" aria-label="Monster health">
            <div className="hp-bar-trail" style={{ width: `${hpPct}%` }} />
            <div className="hp-bar-fill" style={{ width: `${hpPct}%` }} />
            <div
              className="hp-threshold"
              style={{ left: `${100 - effectiveWinScore}%` }}
              title={`${effectiveWinScore}% clear score required to slay`}
            />
          </div>
          <div className="hp-hint">
            <span>Clear {effectiveWinScore}%+ to slay</span>
            <span>
              {won && rewardInfo
                ? `+${rewardInfo.xpEarned ?? earned} XP · +${rewardInfo.coinsEarned || 0} 🪙`
                : `Est. Reward: +${Math.round(
                    150 *
                      difficulty.xpMultiplier *
                      (gearBonuses?.xpMultiplier || 1) *
                      comboMultiplier *
                      (activeBooster?.multiplier || 1)
                  )} XP · 🪙 ${chore.coinReward}`}
            </span>
          </div>
        </div>

        {before && !won && (
          <div className="bonus-track" aria-hidden="true">
            <div className="bonus-fill" style={{ width: `${bonusPct}%` }} />
          </div>
        )}
      </section>

      {!before ? (
        <>
          <p className="mission-brief">
            <strong>Phase 1 — Mess Scan:</strong> Capture a <strong>BEFORE</strong> photo of{' '}
            <em>{chore.name.toLowerCase()}</em>. AI sets boss HP &amp; attaches your mess to the
            monster!
          </p>
          <Camera label="Take Before Photo" onPhoto={handleBeforePhoto} />
          <div className="demo-bar">
            <span>INSTANT DEMO:</span>
            <button
              type="button"
              className="btn-micro"
              onClick={() => handleBeforePhoto(generateDemoPhoto(chore, 'before'))}
            >
              ⚡ Snap Messy Scene
            </button>
          </div>
        </>
      ) : (
        <>
          {messSummary && (
            <div className="mess-scan-banner">
              <strong>🔍 {messSummary}</strong>
              {messItems.length > 0 && (
                <div className="mess-items-list">
                  {messItems.map((item, idx) => (
                    <span key={`${item}-${idx}`} className="mess-item-pill">
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className={`evidence-grid ${after ? '' : 'single'}`}>
            <figure className="evidence-card">
              <img src={before} alt="Before" />
              <figcaption className="evidence-tag">BEFORE</figcaption>
              {scanningBefore && (
                <div className="scanner-overlay">
                  <div className="scanner-line" />
                  <span className="scanner-text">DETECTING MESS…</span>
                </div>
              )}
            </figure>

            {after && (
              <figure className="evidence-card">
                <img src={after} alt="After" />
                <figcaption className="evidence-tag">AFTER</figcaption>
                {busy && (
                  <div className="scanner-overlay">
                    <div className="scanner-line" />
                    <span className="scanner-text">AI COACH SCANNING…</span>
                  </div>
                )}
              </figure>
            )}
          </div>

          {error && (
            <p className="error-banner" role="alert">
              {error}
            </p>
          )}

          {result && (
            <div className={`verdict-card ${won ? 'win' : 'fail'}`} role="status">
              <div className="verdict-head">
                <strong>
                  {!result.same_spot
                    ? 'Different Spot Detected!'
                    : won
                      ? `Victory · +${rewardInfo?.xpEarned || 0} XP · +${rewardInfo?.coinsEarned || 0} 🪙`
                      : 'The Boss Survived'}
                </strong>
                <span className="dmg-chip">
                  {result.score}% · -{damage} HP
                </span>
              </div>
              <p className="verdict-comment">{result.comment}</p>

              {/* Victory Breakdown */}
              {won && rewardInfo && (
                <div className="victory-breakdown">
                  <span>⚔️ Damage Dealt: {damage} HP</span>
                  <span>🪙 Chore Bounty: +{rewardInfo.choreCoins}</span>
                  {rewardInfo.allBossesBonus > 0 && (
                    <span>👑 All Daily Bosses Bonus: +{rewardInfo.allBossesBonus} 🪙</span>
                  )}
                  {rewardInfo.streakMilestoneBonus > 0 && (
                    <span>🔥 Streak Milestone Bonus: +{rewardInfo.streakMilestoneBonus} 🪙</span>
                  )}
                  {rewardInfo.boosterBonusXp > 0 && (
                    <span>🧪 XP Booster Bonus: +{rewardInfo.boosterBonusXp} XP</span>
                  )}
                  {rewardInfo.timeComboAssistXp > 0 && (
                    <span>⏳ Time Combo Parallel Bonus: +{rewardInfo.timeComboAssistXp} XP</span>
                  )}
                </div>
              )}

              {result.coach_tip && (
                <div className="coach-box">
                  <span className="coach-label">🧭 AI COACH</span>
                  <p className="coach-tip-text">{result.coach_tip}</p>
                  {Array.isArray(result.remaining_tasks) && result.remaining_tasks.length > 0 && (
                    <ul className="coach-todo-list">
                      {result.remaining_tasks.map((task, idx) => (
                        <li key={idx}>• {task}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {won && result.diary_entry && (
                <div className="victory-diary-box">
                  <span className="coach-label">📖 {chore.monster}’s Diary</span>
                  <p className="diary-quote">“{result.diary_entry}”</p>
                </div>
              )}

              {result.simulated && (
                <p className="demo-note">
                  DEMO MODE · No GEMINI_API_KEY configured (simulated judge).
                </p>
              )}
            </div>
          )}

          {!busy && !scanningBefore && !won && (
            <>
              <Camera
                label={after ? 'Retake After Photo' : 'Done? Strike with After Photo'}
                onPhoto={(p) => check(p)}
              />
              <div className="demo-bar">
                <span>DEMO STRIKE:</span>
                <button
                  type="button"
                  className="btn-micro"
                  onClick={() => check(generateDemoPhoto(chore, 'partial'), 'partial')}
                >
                  🧭 Partial (AI Coach)
                </button>
                <button
                  type="button"
                  className="btn-micro"
                  onClick={() => check(generateDemoPhoto(chore, 'after'), 'after')}
                >
                  ⚔️ Spotless Slay
                </button>
              </div>
            </>
          )}
        </>
      )}

      <button
        type="button"
        className={won ? 'cta-primary cta-victory' : 'cta-secondary'}
        onClick={() => {
          uiSound();
          onExit();
        }}
        disabled={busy || scanningBefore}
      >
        {won ? 'Claim Victory & Return' : 'Back to Raid Board'}
      </button>
    </div>
  );
}
