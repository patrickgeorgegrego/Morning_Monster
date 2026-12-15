'use client';
import { useState } from 'react';
import { HeroAvatar, PetIllustration } from './Artwork';
import { PETS, SHOP_ITEMS } from '../lib/gameData';
import { getAchievementProgress, getLevelInfo, getPetStage } from '../lib/progress';
import { uiSound, unlockSound } from '../lib/sound';

export default function ProfileView({ progress, rankTitle, onEquip, onUnequip }) {
  const [tab, setTab] = useState('inventory');
  const { level, levelXp, levelPct } = getLevelInfo(progress.xp);
  const equipped = progress.equipped || {};
  const achievements = getAchievementProgress(progress);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const ownedItems = (progress.inventory || [])
    .map((id) => SHOP_ITEMS.find((i) => i.id === id))
    .filter((i) => i && i.category !== 'pet');

  const activePetDef = progress.activePet ? PETS.find((p) => p.id === progress.activePet) : null;
  const activePetState = progress.activePet ? progress.pets?.[progress.activePet] : null;
  const activePetStage = activePetDef ? getPetStage(activePetDef, activePetState) : null;

  return (
    <section className="view-stack">
      <div className="profile-workspace-grid">
        <div className="panel profile-hero-card">
        <div className="profile-top">
          <HeroAvatar skin={equipped.skin} accessory={equipped.accessory} size={80} />
          <div className="profile-identity">
            <span className="element-pill">LEVEL {level} HERO</span>
            <h2 className="profile-rank">{rankTitle}</h2>
            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${levelPct}%` }} />
            </div>
            <div className="xp-stats-row">
              <span>{levelXp} / 500 XP to next</span>
              <span>🪙 {progress.coins || 0}</span>
            </div>
          </div>
        </div>

        <div className="profile-stats-grid">
          <div className="kpi-box">
            <small>STREAK</small>
            <strong>🔥 {progress.streak || 0}d</strong>
            <span>Best: {progress.bestStreak || 0}d</span>
          </div>
          <div className="kpi-box">
            <small>MONSTERS</small>
            <strong>💀 {progress.totalMonsters || 0}</strong>
            <span>{progress.totalChores || 0} chores</span>
          </div>
          <div className="kpi-box">
            <small>TROPHIES</small>
            <strong>
              🏆 {unlockedCount}/{achievements.length}
            </strong>
            <span>{progress.totalCoinsEarned || 0} earned</span>
          </div>
        </div>

        {activePetDef && activePetStage && (
          <div className="profile-pet-strip">
            <PetIllustration
              petId={activePetDef.id}
              stageIndex={activePetStage.stageIndex}
              accessory={activePetState?.accessory}
              size={44}
            />
            <div className="profile-pet-info">
              <small>EQUIPPED COMPANION</small>
              <strong>
                {activePetDef.name} · Lv.{activePetStage.level} ({activePetStage.stageName})
              </strong>
            </div>
          </div>
        )}
      </div>

      <div className="profile-right-col">
      <div className="category-pills">
        <button
          type="button"
          className={`preset-chip ${tab === 'inventory' ? 'active' : ''}`}
          onClick={() => {
            unlockSound();
            uiSound();
            setTab('inventory');
          }}
        >
          🎒 Inventory ({ownedItems.length})
        </button>
        <button
          type="button"
          className={`preset-chip ${tab === 'trophies' ? 'active' : ''}`}
          onClick={() => {
            unlockSound();
            uiSound();
            setTab('trophies');
          }}
        >
          🏆 Trophy Room ({unlockedCount}/{achievements.length})
        </button>
      </div>

      {tab === 'inventory' ? (
        <div className="inventory-list">
          {ownedItems.map((item) => {
            const isEq = equipped[item.category] === item.id;
            const canUnequip = isEq && !item.isDefault;

            return (
              <div key={item.id} className={`inventory-row ${isEq ? 'equipped' : ''}`}>
                <span className="inv-icon">{item.icon}</span>
                <div className="inv-info">
                  <strong>{item.name}</strong>
                  <span>{item.category.toUpperCase()} · {item.description}</span>
                </div>
                {canUnequip ? (
                  <button
                    type="button"
                    className="btn-micro"
                    onClick={() => {
                      unlockSound();
                      uiSound();
                      onUnequip(item.category);
                    }}
                  >
                    UNEQUIP
                  </button>
                ) : isEq ? (
                  <span className="slain-pill">EQUIPPED</span>
                ) : (
                  <button
                    type="button"
                    className="btn-shop-equip"
                    onClick={() => {
                      unlockSound();
                      uiSound();
                      onEquip(item.id);
                    }}
                  >
                    EQUIP
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="trophy-grid">
          {achievements.map((ach) => {
            const pct = Math.round((ach.current / ach.target) * 100);
            return (
              <article
                key={ach.id}
                className={`trophy-card ${ach.unlocked ? 'unlocked' : 'locked'}`}
              >
                <div className="trophy-top">
                  <span className="trophy-icon">{ach.unlocked ? ach.icon : '🔒'}</span>
                  <div className="trophy-meta">
                    <span className="rank-tag">{ach.rarity}</span>
                    <h4>{ach.name}</h4>
                  </div>
                  {ach.unlocked && <span className="slain-pill">UNLOCKED</span>}
                </div>
                <p className="trophy-desc">{ach.description}</p>
                <div className="xp-bar-track">
                  <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="xp-stats-row">
                  <span>
                    {ach.current} / {ach.target}
                  </span>
                  <span>{ach.unlockedAt ? `Earned ${ach.unlockedAt}` : `${pct}%`}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </div>
      </div>
    </section>
  );
}
