// Generates crisp JPEG scene snapshots on an offscreen canvas so hackathon demos
// can exercise the full Mess Detection -> AI Coach -> Boss Slay pipeline instantly.
export function generateDemoPhoto(chore, stage = 'before') {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');

  // Room backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, '#1e293b');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 480);

  // Floor / surface
  ctx.fillStyle = '#273549';
  ctx.fillRect(0, 310, 640, 170);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 310);
  ctx.lineTo(640, 310);
  ctx.stroke();

  // Main chore anchor shape (bed / table / sink / desk)
  ctx.fillStyle = '#334155';
  roundRect(ctx, 110, 185, 420, 175, 20);
  ctx.fill();

  if (stage === 'before') {
    // Messy state: crooked elements, scattered socks/items, chaos marks
    ctx.fillStyle = chore.accent || '#ff6b4a';
    ctx.save();
    ctx.translate(250, 240);
    ctx.rotate(-0.18);
    roundRect(ctx, -110, -45, 220, 95, 16);
    ctx.fill();
    ctx.restore();

    // Crooked pillow / clutter block
    ctx.fillStyle = '#e2e8f0';
    ctx.save();
    ctx.translate(430, 215);
    ctx.rotate(0.28);
    roundRect(ctx, -55, -28, 110, 56, 12);
    ctx.fill();
    ctx.restore();

    // Stray sock / wrapper
    ctx.fillStyle = '#fbbf24';
    roundRect(ctx, 145, 360, 52, 22, 10);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    roundRect(ctx, 430, 375, 64, 24, 10);
    ctx.fill();

    drawStamp(ctx, `BEFORE · ${chore.name.toUpperCase()}`, '#ff6b4a');
  } else if (stage === 'partial') {
    // Mostly tidy, but one crooked pillow / leftover item for AI Coach to catch!
    ctx.fillStyle = '#475569';
    roundRect(ctx, 130, 205, 380, 130, 16);
    ctx.fill();

    // One straight pillow + one noticeably crooked pillow
    ctx.fillStyle = '#e2e8f0';
    roundRect(ctx, 165, 218, 100, 52, 12);
    ctx.fill();

    ctx.save();
    ctx.translate(425, 244);
    ctx.rotate(0.32);
    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, -50, -26, 100, 52, 12);
    ctx.fill();
    ctx.restore();

    // Highlight ring on leftover item
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(425, 244, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    drawStamp(ctx, 'PARTIAL CLEAN · 1 SPOT LEFT', '#fbbf24');
  } else {
    // Spotless clean state
    ctx.fillStyle = '#3b82f6';
    roundRect(ctx, 130, 205, 380, 130, 16);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    roundRect(ctx, 165, 218, 105, 52, 12);
    ctx.fill();
    roundRect(ctx, 370, 218, 105, 52, 12);
    ctx.fill();

    // Sparkles
    drawSparkle(ctx, 150, 155, '#2ee59d');
    drawSparkle(ctx, 485, 160, '#38d9f5');
    drawSparkle(ctx, 320, 135, '#fbbf24');

    drawStamp(ctx, 'AFTER · SPOTLESS FINISH', '#2ee59d');
  }

  return canvas.toDataURL('image/jpeg', 0.82);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSparkle(ctx, cx, cy, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx + 5, cy - 5);
  ctx.lineTo(cx + 16, cy);
  ctx.lineTo(cx + 5, cy + 5);
  ctx.lineTo(cx, cy + 16);
  ctx.lineTo(cx - 5, cy + 5);
  ctx.lineTo(cx - 16, cy);
  ctx.lineTo(cx - 5, cy - 5);
  ctx.closePath();
  ctx.fill();
}

function drawStamp(ctx, text, color) {
  ctx.fillStyle = 'rgba(5, 8, 17, 0.8)';
  roundRect(ctx, 20, 20, 320, 36, 10);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(text, 34, 43);
}
