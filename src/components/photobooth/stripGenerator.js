// ==========================================
// stripGenerator.js — สร้างภาพ Photo Booth 3x1 พื้นหลังสีชมพูธีมงานแต่ง Taii & Toey
// ==========================================

export const STRIP_THEMES = [
  {
    id: 'blush',
    label: 'Blush Pink',
    swatch: '#e8c8c8',
    bgStops: ['#f6e4e4', '#e8c8c8', '#ddb5b5'],
    borderColor: 'rgba(255, 255, 255, 0.78)',
    accentColor: '#9c5864',
    textMain: '#5e323c',
    textSub: '#8b4d5a',
    pillBg: 'rgba(255, 255, 255, 0.92)',
    pillText: '#8b4d5a',
    frameBg: '#ffffff',
    shadowColor: 'rgba(122, 65, 76, 0.18)'
  },
  {
    id: 'ivory',
    label: 'Ivory',
    swatch: '#fbf4e8',
    bgStops: ['#fffcf7', '#fbf4e8', '#f3e5cf'],
    borderColor: 'rgba(197, 165, 122, 0.55)',
    accentColor: '#b08d5f',
    textMain: '#5c4334',
    textSub: '#8e7054',
    pillBg: '#c5a57a',
    pillText: '#ffffff',
    frameBg: '#ffffff',
    shadowColor: 'rgba(122, 89, 72, 0.14)'
  },
  {
    id: 'champagne',
    label: 'Champagne',
    swatch: '#c5a57a',
    bgStops: ['#d8be98', '#c5a57a', '#b18e61'],
    borderColor: 'rgba(251, 244, 232, 0.65)',
    accentColor: '#fbf4e8',
    textMain: '#473021',
    textSub: '#5e412e',
    pillBg: 'rgba(251, 244, 232, 0.92)',
    pillText: '#6b4a33',
    frameBg: '#fffdf9',
    shadowColor: 'rgba(71, 48, 33, 0.22)'
  },
  {
    id: 'mocha',
    label: 'Mocha',
    swatch: '#7a5948',
    bgStops: ['#8c6a57', '#7a5948', '#604335'],
    borderColor: 'rgba(251, 244, 232, 0.38)',
    accentColor: '#e5cdb0',
    textMain: '#fbf4e8',
    textSub: '#e6d2bc',
    pillBg: '#fbf4e8',
    pillText: '#6e4f3f',
    frameBg: '#fbf7f1',
    shadowColor: 'rgba(32, 19, 13, 0.34)'
  }
];

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCoverImage(ctx, img, dx, dy, dw, dh) {
  const imgRatio = img.width / img.height;
  const targetRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    // Source is wider -> crop left & right evenly
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    // Source is taller -> center vertically so full face stays in frame
    sh = img.width / targetRatio;
    sy = (img.height - sh) * 0.5;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Generates a high-resolution 3x1 vertical wedding photo booth strip (900 x 2160 px)
 * with a romantic pink background and Taii & Toey wedding typography.
 *
 * @param {string[]} imageUrls - Array of 3 image URLs (blob/object URLs)
 * @param {object} options
 * @param {string} [options.themeId='blush']
 * @param {string} [options.guestName='']
 * @returns {Promise<{ blob: Blob, previewUrl: string }>}
 */
export async function generatePhotoStrip3x1(imageUrls, { themeId = 'blush', guestName = '' } = {}) {
  const theme = STRIP_THEMES.find((t) => t.id === themeId) || STRIP_THEMES[0];

  // Wait briefly for web fonts so Playfair Display & Prompt render crisply
  if (document?.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if needed
    }
  }

  const width = 900;
  const height = 2200;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Romantic Pink Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, theme.bgStops[0]);
  bgGrad.addColorStop(0.5, theme.bgStops[1]);
  bgGrad.addColorStop(1, theme.bgStops[2]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative soft bokeh circles in background
  ctx.save();
  const bokehs = [
    { x: 110, y: 120, r: 90, a: 0.2 },
    { x: 810, y: 340, r: 110, a: 0.16 },
    { x: 90, y: 1220, r: 120, a: 0.15 },
    { x: 820, y: 1960, r: 130, a: 0.22 },
    { x: 160, y: 2040, r: 80, a: 0.18 }
  ];
  for (const b of bokehs) {
    ctx.fillStyle = `rgba(255, 255, 255, ${b.a})`;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Delicate Outer Stationery Border
  ctx.save();
  drawRoundedRectPath(ctx, 22, 22, width - 44, height - 44, 28);
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // 3. Top Header
  ctx.save();
  ctx.fillStyle = theme.textSub;
  ctx.font = '600 22px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦   ALWAYS & FOREVER   ✦', width / 2, 76);

  ctx.fillStyle = theme.accentColor;
  ctx.font = '400 18px "Prompt", sans-serif';
  ctx.fillText('WEDDING PHOTO BOOTH', width / 2, 110);
  ctx.restore();

  // 4. Three Stacked 4:3 Photo Slots (3 x 1 Strip)
  const loadedImgs = await Promise.all(imageUrls.slice(0, 3).map(loadImage));
  const padX = 56;
  const matPad = 10;
  const slotW = width - padX * 2; // 788
  const slotH = 560;
  const gapY = 28;
  const startY = 148;

  loadedImgs.forEach((img, i) => {
    const y = startY + i * (slotH + gapY);

    // Glossy white card mat with soft theme-matched shadow
    ctx.save();
    ctx.shadowColor = theme.shadowColor || 'rgba(122, 65, 76, 0.18)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = theme.frameBg;
    drawRoundedRectPath(ctx, padX, y, slotW, slotH, 18);
    ctx.fill();
    ctx.restore();

    // Inner clipped photo
    ctx.save();
    drawRoundedRectPath(
      ctx,
      padX + matPad,
      y + matPad,
      slotW - matPad * 2,
      slotH - matPad * 2,
      12
    );
    ctx.clip();
    drawCoverImage(
      ctx,
      img,
      padX + matPad,
      y + matPad,
      slotW - matPad * 2,
      slotH - matPad * 2
    );
    ctx.restore();

    // Subtle film number badge at bottom-right of each frame
    ctx.save();
    const badgeW = 54;
    const badgeH = 28;
    const bx = padX + slotW - matPad - badgeW - 12;
    const by = y + slotH - matPad - badgeH - 12;
    drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 14);
    ctx.fillStyle = 'rgba(74, 48, 56, 0.48)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 15px "Prompt", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`0${i + 1}`, bx + badgeW / 2, by + badgeH / 2 + 1);
    ctx.restore();
  });

  // 5. Bottom Wedding Signature Footer
  const footerTop = startY + 3 * slotH + 2 * gapY + 34;

  // Decorative divider line with heart
  ctx.save();
  ctx.strokeStyle = theme.accentColor;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 170, footerTop);
  ctx.lineTo(width / 2 - 26, footerTop);
  ctx.moveTo(width / 2 + 26, footerTop);
  ctx.lineTo(width / 2 + 170, footerTop);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.accentColor;
  ctx.font = '24px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♥', width / 2, footerTop);
  ctx.restore();

  // Couple Names
  ctx.save();
  ctx.fillStyle = theme.textMain;
  ctx.font = '600 68px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Taii & Toey', width / 2, footerTop + 62);

  // Thai Couple Names
  ctx.fillStyle = theme.textSub;
  ctx.font = '500 24px "Prompt", sans-serif';
  ctx.fillText('วราพร & วุฒิชัย', width / 2, footerTop + 114);

  // Date Pill
  const pillW = 310;
  const pillH = 44;
  const pillX = (width - pillW) / 2;
  const pillY = footerTop + 144;
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 22);
  ctx.fillStyle = theme.pillBg;
  ctx.fill();

  ctx.fillStyle = theme.pillText;
  ctx.font = '600 21px "Prompt", sans-serif';
  ctx.fillText('19 DECEMBER 2026', width / 2, pillY + pillH / 2 + 1);

  // Hashtag & Venue / Guest Signature
  ctx.fillStyle = theme.textMain;
  ctx.font = '500 19px "Prompt", sans-serif';
  const bottomLine = guestName.trim()
    ? `#TAIITOEYWEDDING  •  With love, ${guestName.trim()}`
    : '#TAIITOEYWEDDING  •  Aranyaprathet, Sa Kaeo';
  ctx.fillText(bottomLine, width / 2, footerTop + 218);
  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to generate photo strip'));
          return;
        }
        resolve({
          blob,
          previewUrl: URL.createObjectURL(blob)
        });
      },
      'image/jpeg',
      0.93
    );
  });
}
