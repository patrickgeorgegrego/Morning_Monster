'use client';
import { HERO_GEAR } from '../lib/gear';
import { uiSound, unlockSound } from '../lib/sound';

export default function ArmoryModal({ progress, onToggleGear, onClose }) {
  const equipped = progress.equippedGear || [];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Hero Armory">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <span className="element-pill">EQUIP UP TO 2 RELICS</span>
            <h3>Hero Armory</h3>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="armory-grid">
          {HERO_GEAR.map((item) => {
            const unlocked = item.isUnlocked(progress);
            const active = equipped.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`gear-card ${active ? 'equipped' : ''} ${!unlocked ? 'locked' : ''}`}
                style={{ '--gear-color': item.color }}
                disabled={!unlocked}
                onClick={() => {
                  unlockSound();
                  uiSound();
                  onToggleGear(item.id);
                }}
              >
                <div className="gear-top">
                  <span className="gear-icon">{item.icon}</span>
                  <span className="gear-rarity">{item.rarity}</span>
                </div>
                <strong className="gear-name">{item.name}</strong>
                <p className="gear-desc">{unlocked ? item.desc : `🔒 ${item.unlockText}`}</p>
                <span className="gear-state">
                  {!unlocked ? 'LOCKED' : active ? '✓ EQUIPPED' : 'TAP TO EQUIP'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
