import {tr} from './i18n';
import type {Hit} from './types';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

// Safe margins so Instagram's top profile bar and bottom reply bar never cover the card.
const SAFE_TOP = 216;
const SAFE_BOTTOM = 228;
const PAD_X = 76;
const CONTENT_W = STORY_WIDTH - PAD_X * 2; // 928
const HEADER_H = 56;
const HEADER_GAP = 36;
const FOOTER_GAP = 40;
const MAX_IMAGE_H = 1040;

export interface StoryRect {
 x: number;
 y: number;
 width: number;
 height: number;
}

/**
 * Pure geometry for placing any page or crop inside a 1080×1920 Instagram Story canvas
 * while respecting top/bottom safe zones and preserving aspect ratio without cropping.
 */
export function storyCardLayout(srcWidth: number, srcHeight: number, footerHeight = 250): {
 headerY: number;
 image: StoryRect;
 footerY: number;
} {
 const safeW = Math.max(1, srcWidth);
 const safeH = Math.max(1, srcHeight);
 const availTop = SAFE_TOP + HEADER_H + HEADER_GAP;
 const availBottom = STORY_HEIGHT - SAFE_BOTTOM - footerHeight - FOOTER_GAP;
 const maxH = Math.max(240, Math.min(MAX_IMAGE_H, availBottom - availTop));
 const scale = Math.min(CONTENT_W / safeW, maxH / safeH);
 const width = Math.max(1, Math.round(safeW * scale));
 const height = Math.max(1, Math.round(safeH * scale));
 // Vertically balance the image + footer block inside the safe area.
 const blockH = height + FOOTER_GAP + footerHeight;
 const usableH = STORY_HEIGHT - SAFE_BOTTOM - availTop;
 const topOffset = availTop + Math.max(0, Math.round((usableH - blockH) / 2));
 const x = Math.round((STORY_WIDTH - width) / 2);
 return {
  headerY: SAFE_TOP,
  image: {x, y: topOffset, width, height},
  footerY: topOffset + height + FOOTER_GAP,
 };
}

export function currentStoryTheme(): 'dark' | 'light' {
 if (typeof document !== 'undefined') {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === 'light' || explicit === 'dark') return explicit;
 }
 if (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches) return 'light';
 return 'dark';
}

export const storyName = (hit: Hit) => `galiciana-${hit.path}-${hit.position}-historia.jpg`;

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
 const words = text.trim().split(/\s+/).filter(Boolean);
 if (!words.length) return [];
 const lines: string[] = [];
 let current = '';
 for (const word of words) {
  const candidate = current ? `${current} ${word}` : word;
  if (ctx.measureText(candidate).width <= maxWidth) {
   current = candidate;
  } else {
   if (current) lines.push(current);
   current = word;
   if (lines.length === maxLines - 1) break;
  }
 }
 if (current && lines.length < maxLines) lines.push(current);
 // If words remained after maxLines, add an ellipsis to the last line cleanly.
 const joined = lines.join(' ');
 if (joined.length < words.join(' ').length && lines.length) {
  let last = lines[lines.length - 1];
  while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1).trimEnd();
  lines[lines.length - 1] = last + '…';
 }
 return lines;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
 const radius = Math.min(r, w / 2, h / 2);
 ctx.beginPath();
 ctx.moveTo(x + radius, y);
 ctx.arcTo(x + w, y, x + w, y + h, radius);
 ctx.arcTo(x + w, y + h, x, y + h, radius);
 ctx.arcTo(x, y + h, x, y, radius);
 ctx.arcTo(x, y, x + w, y, radius);
 ctx.closePath();
}

function drawShellMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill: string, stroke: string) {
 const s = size / 28;
 ctx.save();
 ctx.translate(cx - size / 2, cy - size / 2);
 ctx.scale(s, s);
 ctx.beginPath();
 ctx.moveTo(2.2, 12.9);
 ctx.bezierCurveTo(2.2, 6.1, 7.4, 1.6, 14, 1.6);
 ctx.bezierCurveTo(20.6, 1.6, 25.8, 6.1, 25.8, 12.9);
 ctx.lineTo(20.2, 21.8);
 ctx.quadraticCurveTo(14, 27.4, 7.8, 21.8);
 ctx.closePath();
 ctx.fillStyle = fill;
 ctx.fill();
 ctx.strokeStyle = stroke;
 ctx.lineWidth = 1.1;
 ctx.lineJoin = 'round';
 ctx.stroke();
 ctx.beginPath();
 const rays: [number, number][] = [[14, 3.4], [9, 4.3], [19, 4.3], [5, 7.1], [23, 7.1], [3, 11.4], [25, 11.4]];
 for (const [rx, ry] of rays) { ctx.moveTo(14, 21.8); ctx.lineTo(rx, ry); }
 ctx.lineWidth = 0.9;
 ctx.lineCap = 'round';
 ctx.stroke();
 ctx.restore();
}

/**
 * Renders a 1080×1920 JPEG formatted for Instagram Stories, following the active app theme
 * (DESIGN.md dark/light tokens), safe margins, and Galiciana source attribution.
 */
export async function storyCardJpeg(
 source: CanvasImageSource,
 image: {width: number; height: number},
 crop: {x: number; y: number; width: number; height: number},
 title: string,
 meta: string,
 theme: 'dark' | 'light' = currentStoryTheme(),
): Promise<Blob> {
 const sx = Math.max(0, Math.min(image.width - 1, Math.round(crop.x)));
 const sy = Math.max(0, Math.min(image.height - 1, Math.round(crop.y)));
 const sw = Math.max(1, Math.min(image.width - sx, Math.round(crop.width)));
 const sh = Math.max(1, Math.min(image.height - sy, Math.round(crop.height)));

 const canvas = document.createElement('canvas');
 canvas.width = STORY_WIDTH;
 canvas.height = STORY_HEIGHT;
 const ctx = canvas.getContext('2d');
 if (!ctx) throw Error(tr('Non se puido preparar a imaxe para historia.', 'No se pudo preparar la imagen para historia.'));

 const palette = theme === 'light'
  ? {
     bg: '#F3F3EF',
     glow: '#E5E7E2',
     ink: '#202323',
     muted: '#505658',
     accent: '#225F7C',
     border: 'rgba(32, 35, 35, 0.12)',
     shadow: 'rgba(23, 25, 26, 0.18)',
     shellFill: '#225F7C',
     shellStroke: '#F3F3EF',
    }
  : {
     bg: '#17191A',
     glow: '#23282B',
     ink: '#F0F0EB',
     muted: '#BEC2C1',
     accent: '#8DCAE6',
     border: 'rgba(255, 255, 255, 0.10)',
     shadow: 'rgba(0, 0, 0, 0.56)',
     shellFill: '#8DCAE6',
     shellStroke: '#17191A',
    };

 const face = 'Roboto, system-ui, -apple-system, sans-serif';
 // Measure caption lines first so vertical centering is exact.
 const titleSize = 38;
 const titleLH = 48;
 ctx.font = `600 ${titleSize}px ${face}`;
 const titleRows = wrapLines(ctx, title || 'Documento', CONTENT_W, 3);
 const metaSize = 26;
 const metaLH = 36;
 ctx.font = `400 ${metaSize}px ${face}`;
 const metaRows = meta.trim() ? wrapLines(ctx, meta, CONTENT_W, 2) : [];
 const sourceText = tr('Galiciana · Biblioteca Dixital de Galicia', 'Galiciana · Biblioteca Digital de Galicia');
 const footerHeight = 16 + titleRows.length * titleLH + (metaRows.length ? 12 + metaRows.length * metaLH : 0) + 18 + 28;

 const layout = storyCardLayout(sw, sh, footerHeight);

 // 1. Background + gentle radial lift behind the paper
 ctx.fillStyle = palette.bg;
 ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
 const rad = ctx.createRadialGradient(
  STORY_WIDTH / 2,
  layout.image.y + layout.image.height / 2,
  60,
  STORY_WIDTH / 2,
  layout.image.y + layout.image.height / 2,
  780,
 );
 rad.addColorStop(0, palette.glow);
 rad.addColorStop(1, palette.bg);
 ctx.fillStyle = rad;
 ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

 // 2. Subtle top brand header (shell + GALICIANA DE PETO)
 const headerCy = layout.headerY + HEADER_H / 2;
 drawShellMark(ctx, PAD_X + 18, headerCy, 34, palette.shellFill, palette.shellStroke);
 ctx.font = `600 22px ${face}`;
 ctx.fillStyle = palette.muted;
 ctx.textBaseline = 'middle';
 ctx.fillText('GALICIANA DE PETO', PAD_X + 48, headerCy + 1);

 // 3. Framed paper / clipping with soft drop shadow
 const {x, y, width, height} = layout.image;
 ctx.save();
 ctx.shadowColor = palette.shadow;
 ctx.shadowBlur = 44;
 ctx.shadowOffsetX = 0;
 ctx.shadowOffsetY = 18;
 drawRoundedRect(ctx, x, y, width, height, 14);
 ctx.fillStyle = '#F7F4EE';
 ctx.fill();
 ctx.restore();

 ctx.save();
 drawRoundedRect(ctx, x, y, width, height, 14);
 ctx.clip();
 ctx.drawImage(source, sx, sy, sw, sh, x, y, width, height);
 ctx.restore();

 drawRoundedRect(ctx, x, y, width, height, 14);
 ctx.strokeStyle = palette.border;
 ctx.lineWidth = 2;
 ctx.stroke();

 // 4. Editorial caption block underneath
 let cursorY = layout.footerY;
 ctx.fillStyle = palette.accent;
 drawRoundedRect(ctx, PAD_X, cursorY, 72, 4, 2);
 ctx.fill();
 cursorY += 20;

 ctx.textBaseline = 'top';
 ctx.font = `600 ${titleSize}px ${face}`;
 ctx.fillStyle = palette.ink;
 for (const line of titleRows) {
  ctx.fillText(line, PAD_X, cursorY);
  cursorY += titleLH;
 }

 if (metaRows.length) {
  cursorY += 10;
  ctx.font = `400 ${metaSize}px ${face}`;
  ctx.fillStyle = palette.muted;
  for (const line of metaRows) {
   ctx.fillText(line, PAD_X, cursorY);
   cursorY += metaLH;
  }
 }

 cursorY += 16;
 ctx.font = `500 22px ${face}`;
 ctx.fillStyle = palette.muted;
 ctx.globalAlpha = 0.85;
 ctx.fillText(sourceText, PAD_X, cursorY);
 ctx.globalAlpha = 1;

 return await new Promise<Blob>((resolve, reject) =>
  canvas.toBlob(
   b => (b ? resolve(b) : reject(Error(tr('Non se puido converter a JPEG.', 'No se pudo convertir a JPEG.')))),
   'image/jpeg',
   0.92,
  ),
 );
}
