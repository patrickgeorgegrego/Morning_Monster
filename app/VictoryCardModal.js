'use client';
import { useEffect, useRef, useState } from 'react';
import { getDifficultyConfig, getWeeklyStats } from '../lib/progress';

export default function VictoryCardModal({ progress, level, rankTitle, totalBosses, onClose }) {
  const canvasRef = useRef(null);
  const [dataUrl, setDataUrl] = useState('');
  const difficulty = getDifficultyConfig(progress.difficulty?.tier);
  const stats = getWeeklyStats(progress);
  const latestQuote = progress.diary?.[0]?.entry || 'No morning monster could stand against your dawn raid.';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 900;
    const H = 1120;
    canvas.width = W;
    canvas.height = H;

    // Obsidian gradient background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070b14');
    bg.addColorStop(0.55, '#11182c');
    bg.addColorStop(1, '#090d1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Ambient radial glows
    const g1 = ctx.createRadialGradient(180, 180, 20, 180, 180, 380);
    g1.addColorStop(0, 'rgba(255, 107, 74, 0.34)');
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(740, 920, 20, 740, 920, 380);
    g2.addColorStop(0, 'rgba(56, 217, 245, 0.25)');
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Card Border
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    // Header
    ctx.fillStyle = '#ff9b66';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('MORNING RAID // COLLECTIBLE VICTORY CARD', 64, 96);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 62px sans-serif';
    ctx.fillText(rankTitle.toUpperCase(), 64, 174);

    ctx.fillStyle = '#38d9f5';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(
      `LEVEL ${level}  •  ${progress.streak} DAY STREAK  •  ${difficulty.label}`,
      64,
      226
    );

    // Stat boxes
    const boxes = [
      { label: 'TOTAL XP', value: `${progress.xp}` },
      { label: 'TODAY SLAIN', value: `${progress.done.length}/${totalBosses}` },
      { label: 'BEST CLEAR', value: stats.bestTime ? `${stats.bestTime}s` : '—' },
    ];
    boxes.forEach((b, i) => {
      const bx = 64 + i * 264;
      const by = 285;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(bx, by, 244, 150);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 244, 150);

      ctx.fillStyle = '#93a4bd';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(b.label, bx + 22, by + 46);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText(b.value, bx + 22, by + 114);
    });

    // Combo Banner
    ctx.fillStyle = 'rgba(46, 229, 157, 0.14)';
    ctx.fillRect(64, 480, W - 128, 120);
    ctx.strokeStyle = 'rgba(46, 229, 157, 0.45)';
    ctx.strokeRect(64, 480, W - 128, 120);
    ctx.fillStyle = '#2ee59d';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('DAILY RAID STATUS', 92, 526);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(
      progress.done.length >= totalBosses
        ? '🏆 ALL DAWN BOSSES CONQUERED!'
        : `⚔️ ${progress.combo || progress.done.length}x COMBO STREAK ACTIVE`,
      92,
      574
    );

    // Diary Quote Box
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fillRect(64, 650, W - 128, 290);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.strokeRect(64, 650, W - 128, 290);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('LATEST MONSTER DIARY COMPLAINT', 92, 698);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'italic 28px sans-serif';
    wrapText(ctx, `“${latestQuote}”`, 92, 756, W - 184, 40);

    // Footer
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(new Date().toDateString().toUpperCase(), 64, 1044);
    ctx.fillStyle = '#ff8a4c';
    ctx.fillText('WIN YOUR MORNING BEFORE YOUR DAY BEGINS', 360, 1044);

    setDataUrl(canvas.toDataURL('image/png'));
  }, [progress, level, rankTitle, totalBosses, difficulty.label, stats.bestTime, latestQuote]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Victory Raid Card">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <span className="element-pill">SHAREABLE ACHIEVEMENT</span>
            <h3>Victory Raid Card</h3>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <canvas ref={canvasRef} style={{ display: 'none' }} />
        {dataUrl && <img src={dataUrl} alt="Morning Raid Victory Card" className="victory-card-preview" />}

        {dataUrl && (
          <a
            href={dataUrl}
            download={`morning-raid-lvl${level}.png`}
            className="cta-primary"
            style={{ textDecoration: 'none' }}
          >
            ⬇ DOWNLOAD PNG CARD
          </a>
        )}
      </div>
    </div>
  );
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let row = 0;
  for (let n = 0; n < words.length; n += 1) {
    const testLine = `${line}${words[n]} `;
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line, x, y + row * lineHeight);
      line = `${words[n]} `;
      row += 1;
      if (row >= 4) break;
    } else {
      line = testLine;
    }
  }
  if (row < 4) ctx.fillText(line, x, y + row * lineHeight);
}
