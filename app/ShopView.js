'use client';
import { useState } from 'react';
import { SHOP_CATEGORIES, SHOP_ITEMS } from '../lib/gameData';
import { coinSound, missSound, uiSound, unlockSound } from '../lib/sound';

export default function ShopView({ progress, onBuy, onEquip }) {
  const [cat, setCat] = useState('all');
  const [feedback, setFeedback] = useState('');

  const items = cat === 'all' ? SHOP_ITEMS : SHOP_ITEMS.filter((i) => i.category === cat);
  const ownedSet = new Set(progress.inventory || []);
  const equipped = progress.equipped || {};

  function isEquipped(item) {
    if (item.category === 'pet') return progress.activePet === item.petId;
    if (['skin', 'theme', 'accessory', 'victory'].includes(item.category)) {
      return equipped[item.category] === item.id;
    }
    if (item.category === 'booster') {
      return progress.activeBooster?.id === item.id && progress.activeBooster.remaining > 0;
    }
    return false;
  }

  function handleBuy(item) {
    unlockSound();
    const res = onBuy(item.id);
    if (res?.ok) {
      coinSound();
      setFeedback(`Purchased ${item.name}!`);
    } else {
      missSound();
      setFeedback(res?.error || 'Cannot purchase item.');
    }
  }

  return (
    <section className="view-stack">
      <div className="panel view-header-panel">
        <div className="view-head-row">
          <div>
            <span className="element-pill">ROYAL BAZAAR</span>
            <h2 className="view-title">Coin Shop</h2>
          </div>
          <div className="coin-balance-pill">
            <span>🪙</span>
            <strong>{progress.coins || 0}</strong>
          </div>
        </div>
        <p className="view-sub">
          Cosmetics, companions, and XP boosters. Shop items never alter your real-life chore verification scores.
        </p>

        {progress.activeBooster && progress.activeBooster.remaining > 0 && (
          <div className="active-booster-bar">
            <span>🧪 Active: <strong>{progress.activeBooster.name}</strong></span>
            <span>{progress.activeBooster.remaining} quests left</span>
          </div>
        )}

        {feedback && <p className="shop-feedback">{feedback}</p>}
      </div>

      <div className="category-pills">
        {SHOP_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`preset-chip ${cat === c.id ? 'active' : ''}`}
            onClick={() => {
              unlockSound();
              uiSound();
              setCat(c.id);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="shop-grid">
        {items.map((item) => {
          const owned = item.category === 'pet' ? Boolean(progress.pets?.[item.petId]) : ownedSet.has(item.id);
          const itemEquipped = isEquipped(item);
          const canAfford = (progress.coins || 0) >= item.price;

          return (
            <article
              key={item.id}
              className={`shop-card ${itemEquipped ? 'equipped' : ''}`}
              style={{ '--item-accent': item.accent || '#fbbf24' }}
            >
              <div className="shop-card-top">
                <div className="shop-icon-box">{item.icon}</div>
                <div className="shop-meta">
                  <span className="shop-cat-tag">
                    {item.rarity ? `${item.rarity} PET` : item.category.toUpperCase()}
                  </span>
                  <h3>{item.name}</h3>
                </div>
              </div>

              <p className="shop-desc">{item.description}</p>

              <div className="shop-card-foot">
                <span className="shop-price">
                  {item.price === 0 ? 'FREE' : `🪙 ${item.price}`}
                </span>

                {item.consumable ? (
                  <button
                    type="button"
                    className="btn-shop-buy"
                    disabled={!canAfford}
                    onClick={() => handleBuy(item)}
                  >
                    {itemEquipped ? 'REFILL' : canAfford ? 'BUY' : 'NEED COINS'}
                  </button>
                ) : owned ? (
                  <button
                    type="button"
                    className={`btn-shop-equip ${itemEquipped ? 'is-equipped' : ''}`}
                    disabled={itemEquipped}
                    onClick={() => {
                      unlockSound();
                      uiSound();
                      onEquip(item.id);
                      setFeedback(`Equipped ${item.name}!`);
                    }}
                  >
                    {itemEquipped ? '✓ EQUIPPED' : 'EQUIP'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-shop-buy"
                    disabled={!canAfford}
                    onClick={() => handleBuy(item)}
                  >
                    {canAfford ? 'PURCHASE' : 'LOCKED'}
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
