'use client';

export default function BossVisual({ chore, className = 'boss-portrait' }) {
  if (chore?.image) {
    return <img className={className} src={chore.image} alt={chore.monster} />;
  }

  return (
    <div
      className={`${className} custom-boss-emblem`}
      style={{
        '--boss-accent': chore?.accent || '#f45dff',
        '--boss-glow': chore?.glow || 'rgba(244, 93, 255, 0.42)',
      }}
      aria-label={chore?.monster || 'Custom Boss'}
    >
      <svg viewBox="0 0 120 120" className="custom-boss-svg" aria-hidden="true">
        <defs>
          <radialGradient id={`g-${chore?.id || 'c'}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={chore?.accent || '#f45dff'} stopOpacity="0.45" />
            <stop offset="100%" stopColor="#070b14" stopOpacity="0.98" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="56" fill={`url(#g-${chore?.id || 'c'})`} />
        <polygon
          points="60,12 102,36 102,84 60,108 18,84 18,36"
          fill="none"
          stroke={chore?.accent || '#f45dff'}
          strokeWidth="2.4"
          strokeOpacity="0.7"
        />
      </svg>
      <span className="custom-boss-emoji">{chore?.icon || '👾'}</span>
    </div>
  );
}
