import { GiftTheme } from '../types/gift';

const THEME_PALETTE: Record<GiftTheme, { bg: string; surface: string; accent: string; ink: string; muted: string; gold: string }> = {
  pink: { bg: '#fff8f9', surface: '#ffffff', accent: '#b8325c', ink: '#2b1b22', muted: '#7a616c', gold: '#b8914a' },
  purple: { bg: '#faf7fc', surface: '#ffffff', accent: '#6c3fa0', ink: '#241930', muted: '#6d5c7f', gold: '#b39252' },
  red: { bg: '#fcf7f6', surface: '#ffffff', accent: '#9e2133', ink: '#2b1818', muted: '#785757', gold: '#b8914a' },
  blue: { bg: '#f6f9fd', surface: '#ffffff', accent: '#2c5f99', ink: '#172333', muted: '#586c82', gold: '#b39155' },
};

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const result: string[] = [];
  const rawLines = text.split('\n');

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      result.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) result.push(current);
        current = word;
      }
    }
    if (current) result.push(current);
  }
  return result;
}

export async function downloadLoveLetterKeepsake(
  herName: string,
  myName: string,
  letterText: string,
  theme: GiftTheme
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const palette = THEME_PALETTE[theme] || THEME_PALETTE.pink;
  const width = 1080;
  const outerPad = 64;
  const innerPad = 84;
  const contentWidth = width - outerPad * 2 - innerPad * 2;

  // Measure lines first to compute dynamic card height
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return;

  mctx.font = 'italic 38px "Cormorant Garamond", Georgia, serif';
  const lines = wrapTextLines(mctx, letterText, contentWidth);
  const lineHeight = 58;
  const headerBlockHeight = 250;
  const footerBlockHeight = 160;
  const height = Math.max(1220, outerPad * 2 + headerBlockHeight + lines.length * lineHeight + footerBlockHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer warm paper background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Inner ivory card surface
  ctx.fillStyle = palette.surface;
  ctx.fillRect(outerPad, outerPad, width - outerPad * 2, height - outerPad * 2);

  // Double gold frame
  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(outerPad, outerPad, width - outerPad * 2, height - outerPad * 2);
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.strokeRect(outerPad + 16, outerPad + 16, width - (outerPad + 16) * 2, height - (outerPad + 16) * 2);
  ctx.globalAlpha = 1;

  // Kicker header
  ctx.fillStyle = palette.gold;
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A LETTER TO KEEP', width / 2, outerPad + 98);

  // Recipient heading
  ctx.fillStyle = palette.accent;
  ctx.font = 'italic 500 72px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`For ${herName}`, width / 2, outerPad + 178);

  // Hairline divider with tiny heart mark
  const divY = outerPad + 220;
  ctx.strokeStyle = palette.gold;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(outerPad + innerPad, divY);
  ctx.lineTo(width - outerPad - innerPad, divY);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Body letter prose
  ctx.fillStyle = palette.ink;
  ctx.font = '400 38px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'left';
  let y = divY + 86;
  for (const line of lines) {
    if (line === '') {
      y += lineHeight * 0.65;
    } else {
      ctx.fillText(line, outerPad + innerPad, y);
      y += lineHeight;
    }
  }

  // Footer attribution
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.muted;
  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillText(`SAVED WITH LOVE BY ${myName.toUpperCase()}`, width / 2, height - outerPad - 76);

  const safeSlug = herName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'love';

  const link = document.createElement('a');
  link.download = `letter-for-${safeSlug}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
