'use client';
import { useState } from 'react';
import { DEMO_TEAMS } from '../lib/gameData';
import { getTeamMissionStatus } from '../lib/progress';
import { chestSound, coinSound, missSound, uiSound, unlockSound } from '../lib/sound';

const EMBLEMS = ['🛡️', '⚔️', '🐉', '☀️', '🔮', '🏆'];

export default function TeamView({
  progress,
  onJoinDemo,
  onCreateTeam,
  onLeaveTeam,
  onContribute,
  onClaimMission,
}) {
  const [teamName, setTeamName] = useState('');
  const [emblem, setEmblem] = useState('🛡️');
  const [customAmt, setCustomAmt] = useState(25);
  const [msg, setMsg] = useState('');

  const team = progress.team;
  const missions = getTeamMissionStatus(team);

  function handleDonate(amount) {
    unlockSound();
    const res = onContribute(amount);
    if (res?.ok) {
      coinSound();
      setMsg(`Contributed 🪙 ${amount} to ${team.name}'s Treasury!`);
    } else {
      missSound();
      setMsg(res?.error || 'Insufficient coins.');
    }
  }

  function handleClaim(missionId) {
    unlockSound();
    const res = onClaimMission(missionId);
    if (res?.ok) {
      chestSound();
      setMsg(`Mission complete! Claimed +${res.mission.rewardCoins} 🪙 and +${res.mission.rewardXp} XP!`);
    } else {
      missSound();
      setMsg(res?.error || 'Unable to claim.');
    }
  }

  return (
    <section className="view-stack">
      <div className="panel view-header-panel">
        <div className="view-head-row">
          <div>
            <span className="element-pill">COOPERATIVE GUILDS</span>
            <h2 className="view-title">Team Treasury</h2>
          </div>
          <div className="coin-balance-pill">
            <span>🪙</span>
            <strong>{progress.coins || 0}</strong>
          </div>
        </div>
        <p className="view-sub">
          Local Demo Co-op Mode (saved on this device). Join a squad or forge your own to pool coins and complete collective missions.
        </p>
        {msg && <p className="shop-feedback">{msg}</p>}
      </div>

      {!team ? (
        <>
          <div className="panel create-team-panel">
            <span className="planner-label">CREATE CUSTOM LOCAL TEAM</span>
            <div className="create-team-row">
              <input
                type="text"
                className="rpg-input"
                placeholder="Enter guild name…"
                maxLength={26}
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
              />
              <button
                type="button"
                className="btn-alarm"
                disabled={!teamName.trim()}
                onClick={() => {
                  unlockSound();
                  uiSound();
                  onCreateTeam(teamName, emblem);
                  setTeamName('');
                  setMsg('Created your local guild!');
                }}
              >
                FORGE
              </button>
            </div>
            <div className="chip-group">
              {EMBLEMS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className={`preset-chip ${emblem === em ? 'active' : ''}`}
                  onClick={() => setEmblem(em)}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="section-head">
            <h2>Join a Local Demo Squad</h2>
            <span>OFFLINE CO-OP</span>
          </div>

          <div className="team-list">
            {DEMO_TEAMS.map((t) => (
              <article key={t.id} className="panel team-join-card">
                <div className="team-head">
                  <span className="team-emblem">{t.emblem}</span>
                  <div className="team-meta">
                    <h3>{t.name}</h3>
                    <p>{t.motto}</p>
                    <span className="rank-tag">
                      Treasury: 🪙 {t.seedTreasury} · {t.members.length} NPC Members
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-shop-equip"
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    onJoinDemo(t.id);
                    setMsg(`Joined ${t.name}!`);
                  }}
                >
                  JOIN SQUAD
                </button>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="team-workspace-grid">
          <div className="team-left-col">
            <div className="panel active-team-card">
            <div className="team-head">
              <span className="team-emblem">{team.emblem}</span>
              <div className="team-meta">
                <span className="shop-cat-tag">
                  {team.isCustom ? 'CUSTOM LOCAL TEAM' : 'LOCAL DEMO SQUAD'}
                </span>
                <h3>{team.name}</h3>
                <p>{team.motto}</p>
              </div>
              <button
                type="button"
                className="btn-micro"
                onClick={() => {
                  unlockSound();
                  uiSound();
                  onLeaveTeam();
                }}
              >
                LEAVE
              </button>
            </div>

            <div className="report-kpis">
              <div className="kpi-box">
                <small>TREASURY</small>
                <strong>🪙 {team.treasury || 0}</strong>
                <span>Shared vault</span>
              </div>
              <div className="kpi-box">
                <small>YOUR GIFT</small>
                <strong>🪙 {team.contributedCoins || 0}</strong>
                <span>Voluntary</span>
              </div>
              <div className="kpi-box">
                <small>TEAM STREAK</small>
                <strong>🔥 {Math.max(team.seedStreak || 0, team.teamStreak || 0)}d</strong>
                <span>Combined</span>
              </div>
            </div>

            <div className="donate-box">
              <span className="planner-label">CONTRIBUTE COINS TO TREASURY</span>
              <div className="donate-actions">
                {[10, 25, 50].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="preset-chip"
                    disabled={(progress.coins || 0) < amt}
                    onClick={() => handleDonate(amt)}
                  >
                    +🪙 {amt}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={progress.coins || 1}
                  value={customAmt}
                  onChange={(e) => setCustomAmt(Math.max(1, Number(e.target.value) || 1))}
                  className="rpg-input-sm"
                  aria-label="Custom coin amount"
                />
                <button
                  type="button"
                  className="btn-shop-buy"
                  disabled={(progress.coins || 0) < customAmt}
                  onClick={() => handleDonate(customAmt)}
                >
                  SEND
                </button>
              </div>
            </div>
          </div>

          <div className="panel members-panel">
            <span className="planner-label">SQUAD ROSTER</span>
            <div className="members-list">
              <div className="member-row you">
                <span>⚔️</span>
                <strong>You (Hero)</strong>
                <span>+{team.playerChores || 0} chores</span>
              </div>
              {(team.members || []).map((mem, idx) => (
                <div key={idx} className="member-row">
                  <span>{mem.avatar}</span>
                  <strong>{mem.name}</strong>
                  <span>
                    {mem.role} · Lv.{mem.level}
                  </span>
                </div>
              ))}
            </div>
          </div>
          </div>

          <div className="team-right-col">
            <div className="section-head">
              <h2>Collective Missions</h2>
              <span>REWARDS FOR ALL</span>
            </div>

          <div className="missions-list">
            {missions.map((m) => {
              const pct = Math.round((m.current / m.target) * 100);
              return (
                <article key={m.id} className={`panel mission-card ${m.claimed ? 'claimed' : ''}`}>
                  <div className="mission-top">
                    <div>
                      <h4>{m.title}</h4>
                      <p className="shop-desc">{m.description}</p>
                    </div>
                    <span className="xp-pill">
                      +{m.rewardCoins} 🪙 · +{m.rewardXp} XP
                    </span>
                  </div>
                  <div className="xp-bar-track">
                    <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mission-foot">
                    <span>
                      Progress: {m.current} / {m.target}
                    </span>
                    {m.claimed ? (
                      <span className="slain-pill">✓ CLAIMED</span>
                    ) : m.completed ? (
                      <button
                        type="button"
                        className="btn-shop-buy"
                        onClick={() => handleClaim(m.id)}
                      >
                        CLAIM REWARD
                      </button>
                    ) : (
                      <span className="rank-tag">{pct}%</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          </div>
        </div>
      )}
    </section>
  );
}
