'use client';

const SKIN_PALETTE = {
  skin_dawn: { cloak: '#ff7a45', armor: '#64748b', visor: '#fbbf24', aura: 'rgba(255,122,69,0.35)' },
  skin_ember: { cloak: '#fb7185', armor: '#ea580c', visor: '#fde047', aura: 'rgba(251,113,133,0.45)' },
  skin_frost: { cloak: '#38d9f5', armor: '#3b82f6', visor: '#e0f2fe', aura: 'rgba(56,217,245,0.42)' },
  skin_arcane: { cloak: '#a855f7', armor: '#4c1d95', visor: '#f45dff', aura: 'rgba(168,85,247,0.48)' },
  skin_solar: { cloak: '#fbbf24', armor: '#f59e0b', visor: '#fffbeb', aura: 'rgba(251,191,36,0.55)' },
};

export function HeroAvatar({ skin = 'skin_dawn', accessory = null, size = 76 }) {
  const pal = SKIN_PALETTE[skin] || SKIN_PALETTE.skin_dawn;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      className="hero-avatar-svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`heroBg-${skin}`} cx="50%" cy="45%" r="52%">
          <stop offset="0%" stopColor={pal.aura} />
          <stop offset="100%" stopColor="rgba(10,16,30,0.9)" />
        </radialGradient>
      </defs>
      <circle cx="48" cy="48" r="44" fill={`url(#heroBg-${skin})`} stroke={pal.cloak} strokeWidth="2" />

      {/* Dragonscale Mantle */}
      {accessory === 'acc_cloak' && (
        <path
          d="M16 68 L28 38 L48 48 L68 38 L80 68 L64 78 L32 78 Z"
          fill="#9f1239"
          stroke="#fb7185"
          strokeWidth="1.6"
        />
      )}

      {/* Shoulders & Armor */}
      <path
        d="M22 82 C24 62, 34 56, 48 56 C62 56, 72 62, 74 82 Z"
        fill={pal.cloak}
      />
      <path
        d="M32 62 L48 74 L64 62 L60 82 L36 82 Z"
        fill={pal.armor}
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.2"
      />

      {/* Head & Helmet */}
      <circle cx="48" cy="42" r="16" fill="#1e293b" stroke={pal.cloak} strokeWidth="2.2" />
      <path
        d="M32 41 C32 29, 64 29, 64 41 L60 47 L36 47 Z"
        fill={pal.armor}
      />
      {/* Eyes / Visor */}
      {accessory === 'acc_visor' ? (
        <rect x="36" y="38" width="24" height="7" rx="3.5" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.4" />
      ) : (
        <>
          <circle cx="42" cy="42" r="2.4" fill={pal.visor} />
          <circle cx="54" cy="42" r="2.4" fill={pal.visor} />
        </>
      )}

      {/* Sunblade Halo */}
      {accessory === 'acc_halo' && (
        <ellipse cx="48" cy="19" rx="16" ry="4.5" stroke="#fbbf24" strokeWidth="2.6" fill="none" />
      )}

      {/* Astral Crown */}
      {accessory === 'acc_crown' && (
        <path
          d="M34 29 L38 17 L44 25 L48 14 L52 25 L58 17 L62 29 Z"
          fill="#fbbf24"
          stroke="#fef08a"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function PetIllustration({ petId, stageIndex = 0, accessory = null, size = 56 }) {
  const scale = stageIndex === 2 ? 1.06 : stageIndex === 1 ? 1.02 : 0.96;

  return (
    <div
      className="pet-art-wrap"
      style={{ width: size, height: size, transform: `scale(${scale})` }}
    >
      <svg width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
        {petId === 'fire_dragon' && (
          <>
            <circle cx="40" cy="42" r="32" fill="rgba(255,122,69,0.16)" />
            <path d="M18 46 L10 30 L28 36 Z" fill="#ea580c" />
            <path d="M62 46 L70 30 L52 36 Z" fill="#ea580c" />
            <ellipse cx="40" cy="48" rx="18" ry="16" fill="#ff6b4a" />
            <ellipse cx="40" cy="52" rx="10" ry="10" fill="#fde047" />
            <circle cx="40" cy="32" r="14" fill="#ff7a45" />
            <path d="M30 22 L25 10 L35 19 Z" fill="#fbbf24" />
            <path d="M50 22 L55 10 L45 19 Z" fill="#fbbf24" />
            <circle cx="35" cy="31" r="2.6" fill="#fffbeb" />
            <circle cx="45" cy="31" r="2.6" fill="#fffbeb" />
            <path d="M36 39 Q40 42 44 39" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {petId === 'ice_wolf' && (
          <>
            <circle cx="40" cy="42" r="32" fill="rgba(96,165,250,0.16)" />
            <ellipse cx="40" cy="50" rx="17" ry="14" fill="#60a5fa" />
            <path d="M26 26 L22 10 L36 21 Z" fill="#93c5fd" />
            <path d="M54 26 L58 10 L44 21 Z" fill="#93c5fd" />
            <circle cx="40" cy="34" r="14" fill="#3b82f6" />
            <ellipse cx="40" cy="39" rx="8" ry="6" fill="#e0f2fe" />
            <circle cx="35" cy="32" r="2.4" fill="#38d9f5" />
            <circle cx="45" cy="32" r="2.4" fill="#38d9f5" />
            <circle cx="40" cy="38" r="2.2" fill="#0f172a" />
          </>
        )}
        {petId === 'baby_phoenix' && (
          <>
            <circle cx="40" cy="42" r="32" fill="rgba(244,93,255,0.18)" />
            <path d="M16 42 Q24 24 34 38 Z" fill="#f59e0b" />
            <path d="M64 42 Q56 24 46 38 Z" fill="#f59e0b" />
            <ellipse cx="40" cy="48" rx="14" ry="15" fill="#fb7185" />
            <circle cx="40" cy="31" r="12" fill="#f43f5e" />
            <path d="M36 20 L40 8 L44 20 L49 12 L46 23 Z" fill="#fde047" />
            <circle cx="35" cy="30" r="2.3" fill="#fff" />
            <circle cx="45" cy="30" r="2.3" fill="#fff" />
            <path d="M37 35 L40 40 L43 35 Z" fill="#fbbf24" />
          </>
        )}
        {petId === 'shadow_cat' && (
          <>
            <circle cx="40" cy="42" r="32" fill="rgba(168,85,247,0.16)" />
            <path d="M56 56 Q70 46 62 34" stroke="#334155" strokeWidth="5" strokeLinecap="round" fill="none" />
            <ellipse cx="40" cy="50" rx="15" ry="14" fill="#1e293b" stroke="#6366f1" strokeWidth="1.4" />
            <path d="M27 28 L24 12 L37 22 Z" fill="#1e293b" stroke="#6366f1" strokeWidth="1.4" />
            <path d="M53 28 L56 12 L43 22 Z" fill="#1e293b" stroke="#6366f1" strokeWidth="1.4" />
            <circle cx="40" cy="35" r="13" fill="#0f172a" stroke="#6366f1" strokeWidth="1.4" />
            <circle cx="35" cy="34" r="2.6" fill="#c084fc" />
            <circle cx="45" cy="34" r="2.6" fill="#c084fc" />
          </>
        )}
        {petId === 'golden_owl' && (
          <>
            <circle cx="40" cy="42" r="32" fill="rgba(251,191,36,0.16)" />
            <ellipse cx="40" cy="44" rx="18" ry="20" fill="#d97706" />
            <ellipse cx="40" cy="50" rx="11" ry="12" fill="#fde68a" />
            <circle cx="34" cy="33" r="6" fill="#fffbeb" />
            <circle cx="46" cy="33" r="6" fill="#fffbeb" />
            <circle cx="34" cy="33" r="2.5" fill="#0f172a" />
            <circle cx="46" cy="33" r="2.5" fill="#0f172a" />
            <path d="M38 38 L40 43 L42 38 Z" fill="#fbbf24" />
            <path d="M26 24 L22 15 L32 22 Z" fill="#fbbf24" />
            <path d="M54 24 L58 15 L48 22 Z" fill="#fbbf24" />
          </>
        )}

        {/* Evolution Aura Stars */}
        {stageIndex >= 1 && <circle cx="16" cy="20" r="2.5" fill="#fbbf24" />}
        {stageIndex >= 2 && <circle cx="64" cy="18" r="3" fill="#38d9f5" />}
      </svg>

      {accessory && (
        <span className="pet-acc-badge" title="Equipped Pet Accessory">
          {accessory === 'pet_bell'
            ? '🔔'
            : accessory === 'pet_scarf'
              ? '🧣'
              : accessory === 'pet_crown'
                ? '👑'
                : '🥽'}
        </span>
      )}
    </div>
  );
}

export function KingdomIslandSvg({ buildings = {}, unlockedAreas = ['meadow'], selectedId, onSelect }) {
  const hasArea = (area) => unlockedAreas.includes(area);
  const lvl = (id) => buildings[id]?.level || 0;

  return (
    <svg viewBox="0 0 420 270" className="kingdom-island-svg" role="img" aria-label="Fantasy Kingdom Island">
      <defs>
        <linearGradient id="skyGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#172554" />
          <stop offset="60%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
        <linearGradient id="islandRock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="meadowTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
        <linearGradient id="ridgeTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={hasArea('ridge') ? '#38bdf8' : '#334155'} />
          <stop offset="100%" stopColor={hasArea('ridge') ? '#1d4ed8' : '#1e293b'} />
        </linearGradient>
        <linearGradient id="summitTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={hasArea('summit') ? '#fbbf24' : '#475569'} />
          <stop offset="100%" stopColor={hasArea('summit') ? '#b45309' : '#1e293b'} />
        </linearGradient>
      </defs>

      {/* Sky & Stars */}
      <rect width="420" height="270" rx="20" fill="url(#skyGlow)" />
      <circle cx="52" cy="34" r="1.5" fill="#fef08a" opacity="0.8" />
      <circle cx="115" cy="22" r="1.2" fill="#e0f2fe" opacity="0.7" />
      <circle cx="348" cy="28" r="1.8" fill="#fde68a" opacity="0.85" />
      <circle cx="386" cy="64" r="1.2" fill="#fff" opacity="0.6" />
      <circle cx="355" cy="48" r="18" fill="rgba(251,191,36,0.16)" />
      <circle cx="355" cy="48" r="11" fill="#fde68a" opacity="0.85" />

      {/* Drifting Clouds */}
      <ellipse cx="74" cy="66" rx="34" ry="10" fill="rgba(255,255,255,0.08)" />
      <ellipse cx="346" cy="112" rx="38" ry="11" fill="rgba(255,255,255,0.07)" />

      {/* Island Base Rock & Waterfall */}
      <path d="M52 178 L368 178 L314 242 L212 256 L112 238 Z" fill="url(#islandRock)" />
      <path d="M196 184 L214 184 L210 254 L198 254 Z" fill="#38bdf8" opacity="0.72" />

      {/* Tier 1: Sunlit Meadow */}
      <ellipse cx="210" cy="176" rx="164" ry="44" fill="url(#meadowTop)" stroke="#4ade80" strokeWidth="1.5" />
      <path d="M126 176 Q210 198 294 176" stroke="#fde68a" strokeWidth="4" strokeOpacity="0.4" fill="none" strokeDasharray="6 6" />

      {/* Tier 2: Arcane Ridge */}
      <ellipse cx="210" cy="126" rx="116" ry="30" fill="url(#ridgeTop)" stroke={hasArea('ridge') ? '#7dd3fc' : '#475569'} strokeWidth="1.5" />

      {/* Tier 3: Royal Summit */}
      <ellipse cx="210" cy="80" rx="74" ry="20" fill="url(#summitTop)" stroke={hasArea('summit') ? '#fde047' : '#64748b'} strokeWidth="1.5" />

      {/* Building Slots */}
      {/* 1. Small House (Meadow Left) */}
      <g
        className={`island-slot ${selectedId === 'house' ? 'selected' : ''}`}
        onClick={() => onSelect('house')}
        style={{ cursor: 'pointer' }}
      >
        <ellipse cx="116" cy="180" rx="32" ry="12" fill="rgba(0,0,0,0.28)" />
        {lvl('house') === 0 ? (
          <>
            <rect x="98" y="164" width="36" height="16" rx="5" fill="rgba(15,23,42,0.75)" stroke="#94a3b8" strokeDasharray="3 3" />
            <text x="116" y="176" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">+ HOUSE</text>
          </>
        ) : (
          <>
            <rect x="96" y="148" width="40" height="28" rx="3" fill="#fef3c7" stroke="#92400e" strokeWidth="1.5" />
            <path d="M90 150 L116 128 L142 150 Z" fill={lvl('house') >= 2 ? '#ef4444' : '#ea580c'} />
            <rect x="110" y="160" width="12" height="16" rx="2" fill="#78350f" />
            {lvl('house') >= 3 && <circle cx="116" cy="123" r="4" fill="#fbbf24" />}
          </>
        )}
      </g>

      {/* 2. Farm (Meadow Right) */}
      <g
        className={`island-slot ${selectedId === 'farm' ? 'selected' : ''}`}
        onClick={() => onSelect('farm')}
        style={{ cursor: 'pointer' }}
      >
        <ellipse cx="300" cy="180" rx="34" ry="12" fill="rgba(0,0,0,0.28)" />
        {lvl('farm') === 0 ? (
          <>
            <rect x="280" y="164" width="40" height="16" rx="5" fill="rgba(15,23,42,0.75)" stroke="#94a3b8" strokeDasharray="3 3" />
            <text x="300" y="176" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">+ FARM</text>
          </>
        ) : (
          <>
            <rect x="274" y="166" width="52" height="12" rx="4" fill="#eab308" />
            <rect x="292" y="138" width="16" height="30" rx="2" fill="#f8fafc" stroke="#64748b" />
            <path d="M290 140 L300 128 L310 140 Z" fill="#dc2626" />
            <path d="M286 130 L314 150 M314 130 L286 150" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
            {lvl('farm') >= 2 && <circle cx="280" cy="162" r="5" fill="#4ade80" />}
            {lvl('farm') >= 3 && <circle cx="320" cy="162" r="5" fill="#4ade80" />}
          </>
        )}
      </g>

      {/* 3. Training Ground (Ridge Left) */}
      <g
        className={`island-slot ${selectedId === 'training' ? 'selected' : ''}`}
        onClick={() => onSelect('training')}
        style={{ cursor: 'pointer' }}
      >
        <ellipse cx="144" cy="126" rx="28" ry="10" fill="rgba(0,0,0,0.28)" />
        {lvl('training') === 0 ? (
          <>
            <rect x="122" y="112" width="44" height="15" rx="5" fill="rgba(15,23,42,0.8)" stroke={hasArea('ridge') ? '#7dd3fc' : '#475569'} strokeDasharray="3 3" />
            <text x="144" y="122" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
              {hasArea('ridge') ? '+ ARENA' : 'LOCKED'}
            </text>
          </>
        ) : (
          <>
            <rect x="126" y="102" width="36" height="22" rx="4" fill="#7f1d1d" stroke="#fb7185" strokeWidth="1.5" />
            <path d="M132 102 L132 90 L142 95 L132 100" fill="#fbbf24" />
            <path d="M154 102 L154 90 L164 95 L154 100" fill="#fb7185" />
            {lvl('training') >= 2 && <circle cx="144" cy="113" r="5" fill="#fde047" />}
          </>
        )}
      </g>

      {/* 4. Library (Ridge Right) */}
      <g
        className={`island-slot ${selectedId === 'library' ? 'selected' : ''}`}
        onClick={() => onSelect('library')}
        style={{ cursor: 'pointer' }}
      >
        <ellipse cx="276" cy="126" rx="28" ry="10" fill="rgba(0,0,0,0.28)" />
        {lvl('library') === 0 ? (
          <>
            <rect x="252" y="112" width="48" height="15" rx="5" fill="rgba(15,23,42,0.8)" stroke={hasArea('ridge') ? '#7dd3fc' : '#475569'} strokeDasharray="3 3" />
            <text x="276" y="122" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
              {hasArea('ridge') ? '+ LIBRARY' : 'LOCKED'}
            </text>
          </>
        ) : (
          <>
            <rect x="256" y="102" width="40" height="22" rx="3" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.4" />
            <path d="M254 103 C258 84, 294 84, 298 103 Z" fill="#0ea5e9" />
            <circle cx="276" cy="88" r="3.5" fill="#fbbf24" />
          </>
        )}
      </g>

      {/* 5. Magic Tower (Summit Left) */}
      <g
        className={`island-slot ${selectedId === 'tower' ? 'selected' : ''}`}
        onClick={() => onSelect('tower')}
        style={{ cursor: 'pointer' }}
      >
        <ellipse cx="166" cy="78" rx="22" ry="8" fill="rgba(0,0,0,0.28)" />
        {lvl('tower') === 0 ? (
          <>
            <rect x="144" y="65" width="44" height="15" rx="5" fill="rgba(15,23,42,0.8)" stroke={hasArea('summit') ? '#fde047' : '#475569'} strokeDasharray="3 3" />
            <text x="166" y="75" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="700">
              {hasArea('summit') ? '+ TOWER' : 'LOCKED'}
            </text>
          </>
        ) : (
          <>
            <rect x="156" y="42" width="20" height="34" rx="2" fill="#4c1d95" stroke="#c084fc" strokeWidth="1.4" />
            <path d="M152 43 L166 20 L180 43 Z" fill="#a855f7" />
            <circle cx="166" cy="17" r="4" fill="#38d9f5" />
          </>
        )}
      </g>

      {/* 6. Castle (Summit Right/Center) */}
      <g
        className={`island-slot ${selectedId === 'castle' ? 'selected' : ''}`}
        onClick={() => onSelect('castle')}
        style={{ cursor: 'pointer' }}
      >
        <ellipse cx="242" cy="78" rx="28" ry="9" fill="rgba(0,0,0,0.28)" />
        {lvl('castle') === 0 ? (
          <>
            <rect x="218" y="65" width="48" height="15" rx="5" fill="rgba(15,23,42,0.8)" stroke={hasArea('summit') ? '#fde047' : '#475569'} strokeDasharray="3 3" />
            <text x="242" y="75" textAnchor="middle" fill="#cbd5e1" fontSize="8" fontWeight="700">
              {hasArea('summit') ? '+ CASTLE' : 'LOCKED'}
            </text>
          </>
        ) : (
          <>
            <rect x="220" y="46" width="44" height="30" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
            <rect x="216" y="36" width="12" height="40" fill="#94a3b8" />
            <rect x="256" y="36" width="12" height="40" fill="#94a3b8" />
            <rect x="234" y="28" width="16" height="48" fill="#e2e8f0" />
            <path d="M214 37 L222 24 L230 37 Z" fill="#ef4444" />
            <path d="M254 37 L262 24 L270 37 Z" fill="#ef4444" />
            <path d="M232 29 L242 12 L252 29 Z" fill="#fbbf24" />
            <rect x="237" y="60" width="10" height="16" rx="5" fill="#78350f" />
          </>
        )}
      </g>
    </svg>
  );
}

export function ChestSvg({ opened = false, ready = true }) {
  return (
    <svg width="110" height="96" viewBox="0 0 110 96" fill="none" aria-hidden="true">
      {ready && !opened && <circle cx="55" cy="52" r="42" fill="rgba(251,191,36,0.18)" />}
      {opened && <circle cx="55" cy="36" r="40" fill="rgba(251,191,36,0.34)" />}

      {/* Chest Base */}
      <rect x="20" y="46" width="70" height="36" rx="8" fill="#78350f" stroke="#fbbf24" strokeWidth="2.5" />
      <rect x="28" y="46" width="8" height="36" fill="#d97706" />
      <rect x="74" y="46" width="8" height="36" fill="#d97706" />

      {/* Lid */}
      {opened ? (
        <path
          d="M18 44 L24 18 C34 10, 76 10, 86 18 L92 44 Z"
          fill="#92400e"
          stroke="#fbbf24"
          strokeWidth="2.5"
          transform="translate(0, -10)"
        />
      ) : (
        <path
          d="M18 48 L22 28 C34 20, 76 20, 88 28 L92 48 Z"
          fill="#92400e"
          stroke="#fbbf24"
          strokeWidth="2.5"
        />
      )}

      {/* Lock / Sparkle */}
      <rect x="49" y="44" width="12" height="14" rx="3" fill="#fbbf24" />
      <circle cx="55" cy="50" r="2.2" fill="#451a03" />
      {opened && (
        <>
          <circle cx="38" cy="24" r="3" fill="#fde047" />
          <circle cx="55" cy="16" r="4" fill="#fffbeb" />
          <circle cx="72" cy="24" r="3" fill="#38d9f5" />
        </>
      )}
    </svg>
  );
}
