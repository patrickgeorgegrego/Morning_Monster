'use client';
import { useState } from 'react';
import { PetIllustration } from './Artwork';
import { PET_ACCESSORIES, PETS } from '../lib/gameData';
import { getPetStage } from '../lib/progress';
import { coinSound, missSound, petSound, uiSound, unlockSound } from '../lib/sound';

export default function PetsView({
  progress,
  onUnlockPet,
  onSelectActive,
  onInteractPet,
  onEquipAccessory,
}) {
  const [petBounce, setPetBounce] = useState('');
  const [msg, setMsg] = useState('');

  const petsState = progress.pets || {};
  const ownedCount = Object.keys(petsState).length;
  const ownedAcc = progress.petAccessoriesOwned || [];

  function handleUnlock(pet) {
    unlockSound();
    const res = onUnlockPet(pet.id);
    if (res?.ok) {
      coinSound();
      setMsg(`Adopted ${pet.name}!`);
    } else {
      missSound();
      setMsg(res?.error || 'Need more Gold Coins.');
    }
  }

  function handlePlay(pet) {
    unlockSound();
    petSound();
    setPetBounce(pet.id);
    onInteractPet(pet.id);
    setMsg(`${pet.name} happily chirps (+5 Pet XP, +8 Happiness)!`);
    setTimeout(() => setPetBounce(''), 600);
  }

  return (
    <section className="view-stack">
      <div className="panel view-header-panel">
        <div className="view-head-row">
          <div>
            <span className="element-pill">COMPANION SANCTUARY</span>
            <h2 className="view-title">Pet Collection</h2>
          </div>
          <div className="coin-balance-pill">
            <span>🐾</span>
            <strong>
              {ownedCount}/{PETS.length}
            </strong>
          </div>
        </div>
        <p className="view-sub">
          Cosmetic battle companions that gain XP and evolve as you defeat chore monsters.
        </p>
        {msg && <p className="shop-feedback">{msg}</p>}
      </div>

      {ownedAcc.length > 0 && (
        <div className="panel pet-acc-panel">
          <span className="planner-label">OWNED PET ACCESSORIES (TAP TO EQUIP ON ACTIVE PET)</span>
          <div className="chip-group">
            {ownedAcc.map((accId) => {
              const acc = PET_ACCESSORIES.find((a) => a.id === accId);
              if (!acc) return null;
              const isOn = progress.activePet && petsState[progress.activePet]?.accessory === accId;
              return (
                <button
                  key={accId}
                  type="button"
                  disabled={!progress.activePet}
                  className={`preset-chip ${isOn ? 'active' : ''}`}
                  onClick={() => {
                    unlockSound();
                    uiSound();
                    if (progress.activePet) onEquipAccessory(progress.activePet, accId);
                  }}
                >
                  {acc.icon} {acc.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="pets-list">
        {PETS.map((pet) => {
          const state = petsState[pet.id];
          const owned = Boolean(state);
          const isActive = progress.activePet === pet.id;
          const stage = owned ? getPetStage(pet, state) : null;
          const canAfford = (progress.coins || 0) >= pet.price;

          return (
            <article
              key={pet.id}
              className={`panel pet-card ${isActive ? 'active-pet' : ''}`}
              style={{ '--item-accent': pet.rarityColor }}
            >
              <div className="pet-card-main">
                <div className={`pet-art-frame ${petBounce === pet.id ? 'bouncing' : ''}`}>
                  <PetIllustration
                    petId={pet.id}
                    stageIndex={stage?.stageIndex || 0}
                    accessory={state?.accessory}
                    size={68}
                  />
                </div>

                <div className="pet-info">
                  <div className="boss-tags">
                    <span className="element-pill" style={{ color: pet.rarityColor }}>
                      {pet.rarity}
                    </span>
                    <span className="rank-tag">{pet.element}</span>
                    {owned && stage && (
                      <span className="plan-step-pill">
                        LV.{stage.level} · {stage.stageName}
                      </span>
                    )}
                  </div>
                  <h3>{pet.name}</h3>
                  <p className="shop-desc">{pet.tagline}</p>

                  {owned && stage && (
                    <div className="pet-bars">
                      <div className="xp-bar-track">
                        <div
                          className="xp-bar-fill"
                          style={{ width: `${Math.round((stage.xpIntoLevel / stage.xpNeeded) * 100)}%` }}
                        />
                      </div>
                      <div className="xp-stats-row">
                        <span>
                          Pet XP: {stage.xpIntoLevel}/{stage.xpNeeded}
                        </span>
                        <span>❤️ {state.happiness || 80}% Happy</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="pet-actions-row">
                {owned ? (
                  <>
                    <button
                      type="button"
                      className="btn-micro"
                      onClick={() => handlePlay(pet)}
                    >
                      ✨ PET (+XP)
                    </button>
                    <button
                      type="button"
                      className={`btn-shop-equip ${isActive ? 'is-equipped' : ''}`}
                      onClick={() => {
                        unlockSound();
                        uiSound();
                        onSelectActive(isActive ? null : pet.id);
                      }}
                    >
                      {isActive ? '✓ ACTIVE COMPANION' : 'SET ACTIVE'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-shop-buy"
                    disabled={!canAfford}
                    onClick={() => handleUnlock(pet)}
                  >
                    {canAfford ? `ADOPT · 🪙 ${pet.price}` : `NEED 🪙 ${pet.price}`}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
