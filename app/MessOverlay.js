'use client';

export const ACCESSORY_META = {
  sock_ears: { label: 'Sock Ears', icon: '🧦' },
  pillow_crown: { label: 'Crooked Pillow', icon: '🛏️' },
  mug_hat: { label: 'Mug Helmet', icon: '☕' },
  spoon_wand: { label: 'Spoon Staff', icon: '🥄' },
  cable_tangle: { label: 'Tangled Cords', icon: '🔌' },
  bubble_aura: { label: 'Suds Aura', icon: '🫧' },
  dry_cracks: { label: 'Parched Motes', icon: '🍂' },
  wrapper_horns: { label: 'Clutter Horns', icon: '🗞️' },
};

export default function MessOverlay({ accessories = [], accent = '#ff7a45' }) {
  if (!accessories.length) return null;
  const has = (id) => accessories.includes(id);

  return (
    <svg
      className="mess-overlay-svg"
      viewBox="0 0 224 224"
      fill="none"
      aria-hidden="true"
    >
      {has('sock_ears') && (
        <g className="mess-prop prop-float-a">
          {/* Left floppy sock ear */}
          <g transform="translate(36 22) rotate(-24)">
            <path
              d="M12 0 H28 V30 C28 38 36 42 36 50 C36 56 30 60 22 60 C14 60 10 54 10 46 V0 Z"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <rect x="11" y="6" width="16" height="5" rx="2" fill="#ff5c7c" />
            <rect x="11" y="15" width="16" height="4" rx="2" fill="#38d9f5" />
            <path d="M12 46 C12 54 17 58 23 58 C29 58 34 55 34 49" fill="#ff5c7c" opacity="0.85" />
          </g>
          {/* Right floppy sock ear */}
          <g transform="translate(152 14) rotate(22)">
            <path
              d="M12 0 H28 V30 C28 38 36 42 36 50 C36 56 30 60 22 60 C14 60 10 54 10 46 V0 Z"
              fill="#fde68a"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <rect x="11" y="6" width="16" height="5" rx="2" fill="#8b5cf6" />
            <rect x="11" y="15" width="16" height="4" rx="2" fill="#fb7185" />
          </g>
        </g>
      )}

      {has('pillow_crown') && (
        <g className="mess-prop prop-float-b" transform="translate(76 6) rotate(-8)">
          <rect
            x="4"
            y="6"
            width="64"
            height="34"
            rx="12"
            fill="#e2e8f0"
            stroke="#334155"
            strokeWidth="2.2"
          />
          <path d="M12 14 Q36 22 60 14" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="8" cy="10" r="4" fill="#cbd5e1" />
          <circle cx="64" cy="10" r="4" fill="#cbd5e1" />
        </g>
      )}

      {has('mug_hat') && (
        <g className="mess-prop prop-float-b" transform="translate(88 8) rotate(10)">
          <rect
            x="8"
            y="8"
            width="36"
            height="30"
            rx="6"
            fill="#f1f5f9"
            stroke="#1e293b"
            strokeWidth="2.2"
          />
          <path
            d="M44 14 C53 14 53 30 44 30"
            stroke="#f1f5f9"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <ellipse cx="26" cy="10" rx="15" ry="4" fill="#78350f" />
          <path d="M20 2 Q24 -4 20 -9" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </g>
      )}

      {has('spoon_wand') && (
        <g className="mess-prop prop-float-a" transform="translate(174 86) rotate(18)">
          <rect x="11" y="24" width="6" height="72" rx="3" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" />
          <ellipse cx="14" cy="16" rx="11" ry="15" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
          <ellipse cx="11" cy="13" rx="3" ry="6" fill="#ffffff" opacity="0.8" />
        </g>
      )}

      {has('cable_tangle') && (
        <g className="mess-prop prop-float-b">
          <path
            d="M20 156 C6 122, 42 96, 26 68 C16 50, 40 36, 48 54"
            stroke="#38d9f5"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="42" y="48" width="12" height="10" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
          <path
            d="M196 150 C214 126, 184 102, 200 72"
            stroke="#f45dff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      )}

      {has('bubble_aura') && (
        <g className="mess-prop prop-float-a">
          <circle cx="32" cy="88" r="11" fill="#38d9f5" fillOpacity="0.22" stroke="#a5f3fc" strokeWidth="1.6" />
          <circle cx="28" cy="84" r="3" fill="#ffffff" opacity="0.8" />
          <circle cx="192" cy="76" r="14" fill="#2ee59d" fillOpacity="0.2" stroke="#a7f3d0" strokeWidth="1.6" />
          <circle cx="187" cy="71" r="4" fill="#ffffff" opacity="0.8" />
          <circle cx="44" cy="168" r="8" fill="#38d9f5" fillOpacity="0.2" stroke="#bae6fd" strokeWidth="1.4" />
        </g>
      )}

      {has('dry_cracks') && (
        <g className="mess-prop prop-float-b">
          <path d="M26 70 Q36 58 42 74 Q32 82 26 70 Z" fill="#ffb347" stroke="#78350f" strokeWidth="1.5" />
          <path d="M188 124 Q198 112 204 128 Q194 136 188 124 Z" fill="#fb923c" stroke="#78350f" strokeWidth="1.5" />
          <circle cx="38" cy="148" r="3.5" fill={accent} />
          <circle cx="186" cy="58" r="3" fill="#fbbf24" />
        </g>
      )}

      {has('wrapper_horns') && (
        <g className="mess-prop prop-float-a">
          <polygon points="44,44 64,24 68,50" fill="#fb7185" stroke="#0f172a" strokeWidth="2" />
          <polygon points="180,44 160,24 156,50" fill="#a855f7" stroke="#0f172a" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
