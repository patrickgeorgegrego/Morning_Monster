'use client';
import { useState } from 'react';
import { KingdomIslandSvg } from './Artwork';
import { KINGDOM_AREAS, KINGDOM_BUILDINGS } from '../lib/gameData';
import { getBuildingActionCost } from '../lib/progress';
import { buildSound, missSound, uiSound, unlockSound } from '../lib/sound';

export default function KingdomView({ progress, onBuildOrUpgrade }) {
  const [selectedId, setSelectedId] = useState('house');
  const [message, setMessage] = useState('');

  const buildings = progress.kingdom?.buildings || {};
  const unlockedAreas = progress.kingdom?.unlockedAreas || ['meadow'];
  const builtCount = Object.keys(buildings).length;
  const totalLevels = Object.values(buildings).reduce((sum, b) => sum + (b.level || 0), 0);
  const maxTotalLevels = KINGDOM_BUILDINGS.length * 3;

  const selected = KINGDOM_BUILDINGS.find((b) => b.id === selectedId) || KINGDOM_BUILDINGS[0];
  const selectedState = buildings[selected.id];
  const currentLevel = selectedState?.level || 0;
  const area = KINGDOM_AREAS.find((a) => a.id === selected.area);
  const areaUnlocked = unlockedAreas.includes(selected.area);
  const cost = getBuildingActionCost(selected, currentLevel);
  const canAfford = cost !== null && (progress.coins || 0) >= cost;

  function handleAction(buildingId) {
    unlockSound();
    const res = onBuildOrUpgrade(buildingId);
    if (res?.ok) {
      buildSound();
      setMessage(
        res.newLevel === 1
          ? `${res.building.name} constructed on your island!`
          : `${res.building.name} upgraded to Level ${res.newLevel}!`
      );
    } else {
      missSound();
      setMessage(res?.error || 'Cannot build right now.');
    }
  }

  return (
    <section className="view-stack">
      <div className="panel view-header-panel">
        <div className="view-head-row">
          <div>
            <span className="element-pill">FLOATING REALM</span>
            <h2 className="view-title">Kingdom Builder</h2>
          </div>
          <div className="coin-balance-pill">
            <span>🪙</span>
            <strong>{progress.coins || 0}</strong>
          </div>
        </div>
        <div className="kingdom-progress-meta">
          <span>
            🏝️ {builtCount}/{KINGDOM_BUILDINGS.length} Built · Tier {totalLevels}/{maxTotalLevels}
          </span>
          <span>Areas: {unlockedAreas.length}/3</span>
        </div>
      </div>

      <div className="kingdom-workspace-grid">
        <div className="panel island-stage-panel">
        <KingdomIslandSvg
          buildings={buildings}
          unlockedAreas={unlockedAreas}
          selectedId={selectedId}
          onSelect={(id) => {
            unlockSound();
            uiSound();
            setSelectedId(id);
            setMessage('');
          }}
        />
        <p className="island-tap-hint">Tap any plot on the island or select a structure below.</p>
      </div>

      <div className="kingdom-right-col">
        {/* Selected Building Inspector */}
        <div className="panel building-inspector" style={{ '--item-accent': selected.accent }}>
        <div className="inspector-head">
          <div className="shop-icon-box">{selected.icon}</div>
          <div className="inspector-title">
            <span className="shop-cat-tag">
              {area?.name?.toUpperCase()} · {currentLevel > 0 ? `LV ${currentLevel}/${selected.maxLevel}` : 'UNBUILT'}
            </span>
            <h3>{selected.name}</h3>
          </div>
          {currentLevel >= selected.maxLevel && <span className="slain-pill">MAXED</span>}
        </div>

        <p className="shop-desc">{selected.description}</p>

        {!areaUnlocked && (
          <p className="locked-area-note">
            🔒 Unlocks once you build {area.unlockBuildings} structures ({builtCount}/{area.unlockBuildings}).
          </p>
        )}

        {message && <p className="shop-feedback">{message}</p>}

        {cost !== null && (
          <button
            type="button"
            className="cta-primary"
            disabled={!areaUnlocked || !canAfford}
            onClick={() => handleAction(selected.id)}
          >
            {!areaUnlocked
              ? `Unlock ${area.name} First`
              : currentLevel === 0
                ? `Build ${selected.name} · 🪙 ${cost}`
                : `Upgrade to Lv.${currentLevel + 1} · 🪙 ${cost}`}
          </button>
        )}
      </div>

      {/* Building Quick Grid */}
      <div className="building-grid">
        {KINGDOM_BUILDINGS.map((b) => {
          const lvl = buildings[b.id]?.level || 0;
          const bUnlocked = unlockedAreas.includes(b.area);
          return (
            <button
              key={b.id}
              type="button"
              className={`building-tile ${selectedId === b.id ? 'active' : ''} ${!bUnlocked ? 'locked' : ''}`}
              onClick={() => {
                unlockSound();
                uiSound();
                setSelectedId(b.id);
                setMessage('');
              }}
            >
              <span className="b-tile-icon">{b.icon}</span>
              <strong>{b.name}</strong>
              <span className="b-tile-lvl">
                {!bUnlocked ? '🔒 Locked' : lvl === 0 ? `🪙 ${b.basePrice}` : `Lv.${lvl}/${b.maxLevel}`}
              </span>
            </button>
          );
        })}
      </div>
      </div>
      </div>
    </section>
  );
}
