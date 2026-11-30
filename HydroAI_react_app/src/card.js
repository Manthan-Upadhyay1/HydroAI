// Draws the shareable result card on a canvas (1080 x 1350, always the light theme so it prints well).
import { CLASSES, PARAMS, ORDER, fmt } from './params.js';
import { assessUse } from './usage.js';

const HEX = ['#2dbe7e', '#f2c230', '#ff9a3d', '#e5484d'];
const BODY = ['#34B8F0', '#B7C65A', '#D69A4E', '#8A6F7E'];
const INK = '#0c2b3d', MUTED = '#476677', BG = '#e4f5fb', TRACK = '#d6ecf5', SUN = '#ffc83d';
const DISPLAY = (px, w = 600) => `${w} ${px}px Fredoka, "Trebuchet MS", ui-rounded, system-ui, sans-serif`;
const BODYF = (px, w = 700) => `${w} ${px}px Nunito, ui-rounded, system-ui, -apple-system, "Segoe UI", sans-serif`;
const DROP = 'M100 14 C100 14 30 104 30 156 a70 70 0 0 0 140 0 C170 104 100 14 100 14Z';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sticker(ctx, x, y, w, h, r, fill, shadow = 12) {
  ctx.fillStyle = INK; rr(ctx, x + shadow, y + shadow, w, h, r); ctx.fill();
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
}

function drawDroppy(ctx, cls, cx, top, scale) {
  ctx.save();
  ctx.translate(cx - 100 * scale, top);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const body = new Path2D(DROP);
  ctx.fillStyle = BODY[cls]; ctx.fill(body);
  ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(body);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(58, 150); ctx.bezierCurveTo(58, 130, 66, 114, 80, 98); ctx.stroke();
  ctx.strokeStyle = INK;
  if (cls === 3) {
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(68, 140); ctx.lineTo(88, 160); ctx.moveTo(88, 140); ctx.lineTo(68, 160);
    ctx.moveTo(112, 140); ctx.lineTo(132, 160); ctx.moveTo(132, 140); ctx.lineTo(112, 160); ctx.stroke();
  } else {
    const dy = cls === 2 ? 2 : 0;
    for (const x of [78, 122]) {
      ctx.fillStyle = '#fff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, 150, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0C2B3D';
      ctx.beginPath(); ctx.arc(x + 2, 151 + dy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x + 4, 148 + dy, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.lineWidth = 5; ctx.strokeStyle = INK;
  if (cls === 0) {
    ctx.fillStyle = 'rgba(255,106,92,.55)';
    ctx.beginPath(); ctx.ellipse(58, 176, 10, 6, 0, 0, 7); ctx.ellipse(142, 176, 10, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#0C2B3D'; ctx.beginPath(); ctx.moveTo(78, 178); ctx.quadraticCurveTo(100, 206, 122, 178); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (cls === 1) {
    ctx.beginPath(); ctx.moveTo(84, 188); ctx.quadraticCurveTo(100, 192, 116, 186); ctx.stroke();
  } else if (cls === 2) {
    ctx.beginPath(); ctx.moveTo(82, 194); ctx.quadraticCurveTo(100, 174, 118, 194); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(64, 128); ctx.lineTo(90, 134); ctx.moveTo(136, 128); ctx.lineTo(110, 134); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(76, 190); ctx.quadraticCurveTo(82, 181, 88, 190); ctx.quadraticCurveTo(94, 199, 100, 190); ctx.quadraticCurveTo(106, 181, 112, 190); ctx.quadraticCurveTo(118, 199, 124, 190); ctx.stroke();
  }
  ctx.restore();
}

function fit(ctx, text, maxW, font) {
  let t = text; ctx.font = font;
  while (ctx.measureText(t).width > maxW && t.length > 4) t = t.slice(0, -2);
  return t === text ? t : `${t}…`;
}

export async function renderCard({ res, vals, engine }) {
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch { /* fonts are optional */ } }
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const c = CLASSES[res.cls];
  const color = HEX[res.cls];

  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(31,168,230,.35)'; ctx.lineWidth = 5;
  [[90, 1230, 30], [980, 1180, 44], [140, 330, 18], [960, 380, 26], [920, 1280, 14]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); });

  sticker(ctx, 60, 50, 960, 1240, 40, '#ffffff', 14);
  ctx.textBaseline = 'alphabetic';

  // header
  ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.font = DISPLAY(54, 700); ctx.fillText('HydroAI', 110, 140);
  ctx.textAlign = 'right'; ctx.fillStyle = MUTED; ctx.font = BODYF(26, 700);
  ctx.fillText(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), 970, 140);

  // mascot, score and class
  drawDroppy(ctx, res.cls, 540, 165, 1.2);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = DISPLAY(150, 700);
  ctx.fillText(String(Math.round(res.score)), 540, 610);
  ctx.fillStyle = MUTED; ctx.font = BODYF(28, 700);
  ctx.fillText(`${res.hasFC ? 'water quality score' : 'estimated water quality score'} · lower is better`, 540, 652);

  ctx.font = DISPLAY(44, 600);
  const pillW = ctx.measureText(c.name).width + 80;
  sticker(ctx, 540 - pillW / 2, 680, pillW, 72, 36, color, 6);
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText(c.name, 540, 731);
  ctx.fillStyle = MUTED; ctx.font = BODYF(26, 700);
  const sub = res.hasFC ? `Official class: ${c.official}` : `Likely between ${Math.round(res.range[0])} and ${Math.round(res.range[1])} · no bacteria test`;
  ctx.fillText(sub, 540, 796);

  // drinking / best-use banner (never green: Droppy never says water is safe to drink)
  const use = assessUse(vals);
  const DRINK_HEX = { disinfect: '#f2c230', treat: '#ff9a3d', unknown: '#9bdcf7', no: '#e5484d' };
  sticker(ctx, 130, 824, 820, 84, 26, DRINK_HEX[use.level], 6);
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.font = BODYF(31, 800);
  ctx.fillText(use.drinking.short, 540, 862);
  ctx.font = BODYF(22, 700);
  ctx.fillText(use.best === 'below' ? 'Below CPCB best-use Class E' : `CPCB best-use Class ${use.best} · ${use.uses.find((u) => u.id === use.best).name}`, 540, 894);

  // 0..150 scale with zones
  const bx = 130, bw = 820, by = 946, bh = 26, MAX = 150;
  const zones = [[0, 50], [50, 75], [75, 100], [100, 150]];
  zones.forEach(([a, b], i) => {
    ctx.fillStyle = HEX[i];
    const x0 = bx + (a / MAX) * bw, x1 = bx + (b / MAX) * bw;
    ctx.fillRect(x0, by, x1 - x0, bh);
  });
  ctx.lineWidth = 5; ctx.strokeStyle = INK; rr(ctx, bx, by, bw, bh, 13); ctx.stroke();
  const mx = bx + (Math.min(MAX, Math.max(0, res.score)) / MAX) * bw;
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(mx, by + bh + 4); ctx.lineTo(mx - 16, by + bh + 34); ctx.lineTo(mx + 16, by + bh + 34); ctx.closePath(); ctx.fill();
  if (res.range) {
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round';
    const x0 = bx + (Math.max(0, res.range[0]) / MAX) * bw, x1 = bx + (Math.min(MAX, res.range[1]) / MAX) * bw;
    ctx.beginPath(); ctx.moveTo(x0, by - 14); ctx.lineTo(x1, by - 14); ctx.stroke();
  }

  // measurement rows
  const parts = ORDER.filter((k) => res.parts[k] != null);
  const maxPart = Math.max(...parts.map((k) => res.parts[k]), 1);
  let y = 1046;
  ctx.textAlign = 'left';
  for (const k of parts) {
    const p = PARAMS[k];
    ctx.fillStyle = INK; ctx.font = BODYF(28, 800);
    ctx.fillText(p.name.split(' (')[0], 110, y);
    ctx.fillStyle = MUTED; ctx.font = BODYF(24, 700);
    ctx.fillText(`${fmt(vals[k], k)} ${p.unit}`, 110, y + 30);
    const tx = 520, tw = 330;
    ctx.fillStyle = TRACK; rr(ctx, tx, y - 22, tw, 28, 14); ctx.fill();
    const w = Math.max(16, (res.parts[k] / maxPart) * tw);
    ctx.fillStyle = res.parts[k] === maxPart && res.parts[k] > 8 ? HEX[3] : '#1fa8e6'; rr(ctx, tx, y - 22, w, 28, 14); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; rr(ctx, tx, y - 22, tw, 28, 14); ctx.stroke();
    ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.font = BODYF(28, 800);
    const pts = Math.round(res.parts[k]);
    ctx.fillText(`${pts} ${pts === 1 ? 'pt' : 'pts'}`, 970, y);
    ctx.textAlign = 'left';
    y += 52;
  }

  // footer
  ctx.textAlign = 'center'; ctx.fillStyle = MUTED; ctx.font = BODYF(21, 700);
  ctx.fillText(fit(ctx, 'Learning tool built on CPCB and National Water Data Portal data. Not a lab test.', 840, BODYF(21, 700)), 540, 1262);
  return cv;
}

export function canvasToBlob(cv) {
  return new Promise((resolve, reject) => cv.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/png'));
}
