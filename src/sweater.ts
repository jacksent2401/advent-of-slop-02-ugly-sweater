// Ugly sweater generator: seeded, deterministic, drawn on a 2D canvas.

export const CANVAS_W = 640;
export const CANVAS_H = 720;
export const MAX_LEVEL = 5;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hsl = (h: number, s: number, l: number): string => `hsl(${h}, ${s}%, ${l}%)`;

const TEXTS = ['Merry Christmas', 'Ho Ho Ho', 'Xmas', 'Grinch', 'Naughty', 'Jolly', 'Deck the Halls', 'Fro Yule'];
const FONTS = ['"Comic Sans MS"', 'Impact', 'fantasy', 'cursive', 'serif'];

type MotifKind = 'reindeer' | 'snowflake' | 'tree' | 'snowman' | 'candy' | 'bell' | 'santa' | 'text';

interface Motif {
  kind: MotifKind;
  x: number;
  y: number;
  size: number;
  rot: number;
  scale: number;
  color: string;
  text?: string;
  font?: string;
}

interface Sparkle {
  x: number;
  y: number;
  s: number;
}

export interface SweaterState {
  seed: number;
  level: number;
  baseHue: number;
  sleeveHue: number;
  mismatched: boolean;
  motifs: Motif[];
  sparkles: Sparkle[];
  pills: { x: number; y: number; a: number }[];
  distortion: number;
  ugliness: number;
  label: string;
}

const LABELS: [number, string][] = [
  [20, 'Tasteful'],
  [40, 'Festive'],
  [60, 'Questionable'],
  [75, 'Bold choice'],
  [90, 'Eyes bleeding'],
  [101, 'A crime against Christmas'],
];

export function uglinessLabel(score: number): string {
  for (const [cap, label] of LABELS) if (score < cap) return label;
  return LABELS.at(-1)![1];
}

// Sweater geometry.
const BODY = { x: 160, y: 150, w: 320, h: 510 };
const SLEEVES = [
  { ax: 185, ay: 205, bx: 80, by: 445 },
  { ax: 455, ay: 205, bx: 560, by: 445 },
];
const SLEEVE_W = 70;

// Offscreen canvas for measuring text motif widths.
const measureCtx = (
  typeof document !== 'undefined'
    ? document.createElement('canvas')
    : { getContext: () => null }
).getContext('2d') as CanvasRenderingContext2D | null;

function textWidth(text: string, font: string, size: number): number {
  if (!measureCtx) return text.length * size * 0.28;
  measureCtx.font = `bold ${size * 0.5}px ${font}`;
  return measureCtx.measureText(text).width;
}

function sleevePath(s: (typeof SLEEVES)[number]): Path2D {
  const p = new Path2D();
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const hw = SLEEVE_W / 2;
  // Wound opposite to bodyPath so the silhouette's nonzero fill/clip keeps
  // the sleeve-body overlap solid (opposite windings cancel to zero there).
  p.moveTo(s.ax - nx * hw, s.ay - ny * hw);
  p.lineTo(s.bx - nx * hw, s.by - ny * hw);
  p.arc(s.bx, s.by, hw, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  p.lineTo(s.ax + nx * hw, s.ay + ny * hw);
  p.closePath();
  return p;
}

function bodyPath(): Path2D {
  const p = new Path2D();
  const { x, y, w, h } = BODY;
  const cx = x + w / 2;
  const neckHalf = 50;
  const shY = y + 36; // shoulder tips sit below the neck — sloped shoulders
  p.moveTo(x, shY);
  p.quadraticCurveTo(x + 45, y - 8, cx - neckHalf, y); // left shoulder slope
  p.quadraticCurveTo(cx, y + 30, cx + neckHalf, y); // neckline dip
  p.quadraticCurveTo(x + w - 45, y - 8, x + w, shY); // right shoulder slope
  p.quadraticCurveTo(x + w + 5, y + 160, x + w - 10, y + h - 22); // right side: chest bow, then taper
  p.quadraticCurveTo(x + w - 10, y + h, x + w - 32, y + h);
  p.lineTo(x + 32, y + h);
  p.quadraticCurveTo(x + 10, y + h, x + 10, y + h - 22);
  p.quadraticCurveTo(x - 5, y + 160, x, shY); // left side
  p.closePath();
  return p;
}

// Raglan seam: diagonal from the collar edge down to the underarm.
function drawKnit(ctx: CanvasRenderingContext2D, state: SweaterState) {
  const rnd = mulberry32(state.seed);
  for (let row = 0; row * 14 < BODY.h + 60; row++) {
    const y = BODY.y - 10 + row * 14;
    const offset = row % 2 === 0 ? 0 : 6;
    for (let x = BODY.x - 100; x < BODY.x + BODY.w + 100; x += 12) {
      // Stitches follow the fabric's vertical gradient, so the knit reads as one woven piece.
      const light = 37 + (1 - (y - BODY.y) / BODY.h) * 11 + rnd() * 12;
      ctx.strokeStyle = hsl(state.baseHue, 60, light);
      ctx.globalAlpha = 0.35 + rnd() * 0.4;
      ctx.lineWidth = 1.5 + rnd();
      const jx = (rnd() - 0.5) * 3;
      const jy = (rnd() - 0.5) * 2;
      ctx.beginPath();
      ctx.moveTo(x + offset + jx, y + jy);
      ctx.lineTo(x + offset + 6 + jx, y + 7 + jy);
      ctx.lineTo(x + offset + 12 + jx, y + jy);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function raglanSeam(s: (typeof SLEEVES)[number]): { x1: number; y1: number; cx: number; cy: number; x2: number; y2: number } {
  const cx0 = BODY.x + BODY.w / 2;
  const left = s.ax < cx0;
  const x1 = cx0 + (left ? -50 : 50);
  const y1 = BODY.y + 4;
  const x2 = s.ax + (left ? 14 : -14);
  const y2 = s.ay + 30;
  return { x1, y1, cx: (x1 + x2) / 2 + (left ? -12 : 12), cy: (y1 + y2) / 2 + 18, x2, y2 };
}

function silhouettePath(): Path2D {
  const p = new Path2D();
  p.addPath(bodyPath());
  for (const s of SLEEVES) p.addPath(sleevePath(s));
  return p;
}

function sleevePoint(s: (typeof SLEEVES)[number], rnd: () => number): { x: number; y: number } {
  const t = 0.15 + rnd() * 0.7;
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const off = (rnd() - 0.5) * (SLEEVE_W - 30);
  return { x: s.ax + dx * t + nx * off, y: s.ay + dy * t + ny * off };
}

export function generateSweater(seed: number, level: number): SweaterState {
  const rnd = mulberry32(seed * 7919 + level * 104729);
  const FESTIVE_HUES = [355, 15, 140, 35, 285, 210, 55];
  const baseHue = level <= 2
    ? FESTIVE_HUES[Math.floor(rnd() * FESTIVE_HUES.length)]!
    : Math.floor(rnd() * 360);
  const mismatched = level >= 2 && rnd() < 0.7;
  const sleeveHue = mismatched ? Math.floor(rnd() * 360) : (baseHue + 180) % 360;
  const distortion = level * 0.12;

  const motifCount = 3 + level * 2 + Math.floor(rnd() * 2);
  const motifs: Motif[] = [];
  let attempts = 0;
  while (motifs.length < motifCount && attempts < 400) {
    attempts++;
    const onSleeve = rnd() < 0.35;
    const sleeve = SLEEVES[rnd() < 0.5 ? 0 : 1]!;
    const pos = onSleeve
      ? sleevePoint(sleeve, rnd)
      : {
          x: BODY.x + 25 + rnd() * (BODY.w - 50),
          y: BODY.y + 45 + rnd() * (BODY.h - 90),
        };
    if (motifs.some((m) => Math.hypot(m.x - pos.x, m.y - pos.y) < 85)) continue;

    const kindRoll = rnd();
    const kind: MotifKind =
      kindRoll < 0.3 ? 'text' : kindRoll < 0.45 ? 'reindeer' : kindRoll < 0.6 ? 'snowflake' : kindRoll < 0.7 ? 'tree' : kindRoll < 0.8 ? 'snowman' : kindRoll < 0.9 ? 'candy' : kindRoll < 0.95 ? 'bell' : 'santa';
    const hue = Math.floor(rnd() * 360);
    const size = 34 + rnd() * 26;
    const font = kind === 'text' ? FONTS[Math.floor(rnd() * FONTS.length)] : undefined;
    const text = kind === 'text' ? TEXTS[Math.floor(rnd() * TEXTS.length)] : undefined;
    // Text must fit fully inside the body, or the silhouette clip cuts the glyphs.
    if (kind === 'text' && (onSleeve || pos.y < BODY.y + 45)) continue;
    if (kind === 'text') {
      const w = textWidth(text!, font!, size);
      if (pos.x - w / 2 < BODY.x + 6 || pos.x + w / 2 > BODY.x + BODY.w - 6) continue;
    }
    motifs.push({
      kind,
      x: pos.x,
      y: pos.y,
      size,
      rot: (rnd() - 0.5) * distortion * 1.2,
      scale: 1 + (rnd() - 0.5) * distortion * 0.6,
      color: hsl(hue, 80 + Math.floor(rnd() * 20), 45 + Math.floor(rnd() * 20)),
      text,
      font,
    });
  }

  const sparkles: Sparkle[] = [];
  const sparkleCount = level * 10 + Math.floor(rnd() * 8);
  for (let i = 0; i < sparkleCount; i++) {
    sparkles.push({ x: BODY.x + rnd() * BODY.w, y: BODY.y + rnd() * BODY.h, s: 3 + rnd() * 7 });
  }

  const pills: { x: number; y: number; a: number }[] = [];
  const pillCount = level * 25;
  for (let i = 0; i < pillCount; i++) {
    pills.push({ x: BODY.x + rnd() * BODY.w, y: BODY.y + rnd() * BODY.h, a: 0.15 + rnd() * 0.1 });
  }

  const hueClash =
    (mismatched ? 12 : 0) +
    Math.min(12, Math.abs(((baseHue - sleeveHue) % 360 + 360) % 360 > 180
      ? 360 - ((baseHue - sleeveHue) % 360)
      : (baseHue - sleeveHue) % 360) * 0.05);

  const ugliness = Math.max(
    0,
    Math.min(100, Math.round(6 + level * 15 + motifCount * 1.5 + sparkleCount * 0.15 + hueClash)),
  );

  return {
    seed,
    level,
    baseHue,
    sleeveHue,
    mismatched,
    motifs,
    sparkles,
    pills,
    distortion,
    ugliness,
    label: uglinessLabel(ugliness),
  };
}

function drawMotif(ctx: CanvasRenderingContext2D, m: Motif): void {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  ctx.scale(m.scale, m.scale);
  const s = m.size;
  const c = m.color;
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.strokeStyle = c;
  ctx.fillStyle = c;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (m.kind) {
    case 'reindeer': {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.5, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s * 0.55, -s * 0.25, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      for (const [lx, ly] of [[-0.35, 0.25], [-0.15, 0.25], [0.15, 0.25], [0.35, 0.25]] as const) {
        ctx.beginPath();
        ctx.moveTo(s * lx, s * ly);
        ctx.lineTo(s * lx, s * (ly + 0.35));
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(s * 0.6, -s * 0.42);
      ctx.lineTo(s * 0.5, -s * 0.7);
      ctx.moveTo(s * 0.5, -s * 0.55);
      ctx.lineTo(s * 0.38, -s * 0.68);
      ctx.moveTo(s * 0.6, -s * 0.42);
      ctx.lineTo(s * 0.72, -s * 0.72);
      ctx.moveTo(s * 0.66, -s * 0.58);
      ctx.lineTo(s * 0.78, -s * 0.66);
      ctx.stroke();
      ctx.fillStyle = '#e02020';
      ctx.beginPath();
      ctx.arc(s * 0.72, -s * 0.22, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'snowflake': {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -s * 0.6);
        ctx.moveTo(0, -s * 0.35);
        ctx.lineTo(s * 0.15, -s * 0.5);
        ctx.moveTo(0, -s * 0.35);
        ctx.lineTo(-s * 0.15, -s * 0.5);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'tree': {
      ctx.fillStyle = c;
      for (let i = 0; i < 3; i++) {
        const ty = -s * 0.5 + i * s * 0.25;
        const tw = s * (0.35 + i * 0.18);
        ctx.beginPath();
        ctx.moveTo(0, ty - s * 0.2);
        ctx.lineTo(tw, ty + s * 0.15);
        ctx.lineTo(-tw, ty + s * 0.15);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(-s * 0.06, s * 0.28, s * 0.12, s * 0.22);
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.arc(0, -s * 0.68, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'snowman': {
      ctx.fillStyle = '#f4f7fb';
      ctx.strokeStyle = '#8fa3b8';
      for (const [cy, r] of [[0.35, 0.32], [0.02, 0.24], [-0.3, 0.18]] as const) {
        ctx.beginPath();
        ctx.arc(0, s * cy, s * r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = c;
      ctx.fillRect(-s * 0.16, -s * 0.52, s * 0.32, s * 0.08);
      ctx.fillRect(-s * 0.08, -s * 0.72, s * 0.16, s * 0.2);
      ctx.fillStyle = '#e8632a';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.3);
      ctx.lineTo(s * 0.22, -s * 0.26);
      ctx.lineTo(0, -s * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(0, s * 0.28, s * 0.04, 0, Math.PI * 2);
      ctx.arc(0, s * 0.44, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'candy': {
      ctx.lineWidth = s * 0.14;
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, -s * 0.2, s * 0.25, Math.PI, 0, false);
      ctx.lineTo(0, s * 0.55);
      ctx.stroke();
      ctx.setLineDash([s * 0.12, s * 0.12]);
      ctx.strokeStyle = '#e02020';
      ctx.beginPath();
      ctx.arc(0, -s * 0.2, s * 0.25, Math.PI, 0, false);
      ctx.lineTo(0, s * 0.55);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'bell': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, s * 0.3);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.45, 0, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.45, s * 0.3, s * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-s * 0.36, s * 0.3, s * 0.72, s * 0.09);
      ctx.beginPath();
      ctx.arc(0, s * 0.46, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'santa': {
      ctx.fillStyle = '#f2c9a0';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-s * 0.38, -s * 0.15);
      ctx.lineTo(0, -s * 0.62);
      ctx.lineTo(s * 0.38, -s * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-s * 0.42, -s * 0.2, s * 0.84, s * 0.1);
      ctx.beginPath();
      ctx.arc(0, -s * 0.66, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(0, s * 0.3, s * 0.32, s * 0.18, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(-s * 0.12, -s * 0.05, s * 0.04, 0, Math.PI * 2);
      ctx.arc(s * 0.12, -s * 0.05, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'text': {
      ctx.font = `bold ${s * 0.5}px ${m.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.text ?? 'Xmas', 0, 0);
      break;
    }
  }
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, sp: Sparkle): void {
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -sp.s);
  ctx.lineTo(0, sp.s);
  ctx.moveTo(-sp.s, 0);
  ctx.lineTo(sp.s, 0);
  ctx.stroke();
  ctx.restore();
}

export function renderSweater(ctx: CanvasRenderingContext2D, state: SweaterState): void {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  const silhouette = silhouettePath();

  // Base fills: vertical gradient so the fabric reads as lit, not flat.
  ctx.save();
  const baseGrad = ctx.createLinearGradient(0, BODY.y, 0, BODY.y + BODY.h);
  baseGrad.addColorStop(0, hsl(state.baseHue, 65, 48));
  baseGrad.addColorStop(0.5, hsl(state.baseHue, 65, 43));
  baseGrad.addColorStop(1, hsl(state.baseHue, 65, 37));
  ctx.fillStyle = baseGrad;
  ctx.fill(silhouette);
  ctx.restore();

  // Knit texture.
  ctx.save();
  ctx.clip(silhouette);
  drawKnit(ctx, state);
  ctx.restore();

  // Raglan seams: collar edge to underarm, so sleeves read as set-in pieces.
  const raglan = () => {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const s of SLEEVES) {
      const r = raglanSeam(s);
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.quadraticCurveTo(r.cx, r.cy, r.x2, r.y2);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  };
  raglan();
  // Mismatched sleeves keep their own hue.
  if (state.mismatched) {
    for (const s of SLEEVES) {
      const sp = sleevePath(s);
      // Clip to the silhouette so the sleeve cap edge never pokes past the
      // outline; the overlap stays filled and the body repaint below covers it.
      ctx.save();
      ctx.clip(silhouette);
      const sl = ctx.createLinearGradient(s.ax, s.ay, s.bx, s.by);
      sl.addColorStop(0, hsl(state.sleeveHue, 65, 45));
      sl.addColorStop(1, hsl(state.sleeveHue, 65, 36));
      ctx.fillStyle = sl;
      ctx.fill(sp);
      ctx.restore();
      // Soft seam where the sleeve meets the body.
      const dx = s.bx - s.ax;
      const dy = s.by - s.ay;
      const len = Math.hypot(dx, dy);
      const nx = -dy / len;
      const ny = dx / len;
      const hw = SLEEVE_W / 2;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(s.ax + nx * hw, s.ay + ny * hw);
      ctx.lineTo(s.ax - nx * hw, s.ay - ny * hw);
      ctx.stroke();
    }
  }
  // The mismatched sleeves painted over the body; re-paint the body on top
  // so its fabric covers the sleeve caps in the overlap region.
  if (state.mismatched) {
    const body = bodyPath();
    ctx.save();
    ctx.clip(body);
    const bodyGrad = ctx.createLinearGradient(0, BODY.y, 0, BODY.y + BODY.h);
    bodyGrad.addColorStop(0, hsl(state.baseHue, 65, 48));
    bodyGrad.addColorStop(0.5, hsl(state.baseHue, 65, 43));
    bodyGrad.addColorStop(1, hsl(state.baseHue, 65, 37));
    ctx.fillStyle = bodyGrad;
    ctx.fill(body);
    drawKnit(ctx, state);
    ctx.restore();
    raglan();
  }
  // Pilling.
  for (const p of state.pills) {
    ctx.fillStyle = `rgba(255, 255, 255, ${p.a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vignette: darkens toward every edge (body and sleeves) for volume.
  const cx = BODY.x + BODY.w / 2;
  const cy = BODY.y + BODY.h / 2;
  const vig = ctx.createRadialGradient(cx, cy, 120, cx, cy, 500);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = vig;
  ctx.fill(silhouette);
  // Soft light from above.
  const topLight = ctx.createLinearGradient(0, BODY.y, 0, BODY.y + 180);
  topLight.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
  topLight.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = topLight;
  ctx.fill(silhouette);
  ctx.restore();

  // Motifs and sparkles (clipped to the sweater).
  ctx.save();
  ctx.clip(silhouette);
  for (const m of state.motifs) drawMotif(ctx, m);
  for (const sp of state.sparkles) drawSparkle(ctx, sp);
  ctx.restore();

  // Collar.
  const neckHalf = 50;
  const cx0 = BODY.x + BODY.w / 2 - neckHalf;
  const cx1 = BODY.x + BODY.w / 2 + neckHalf;
  ctx.save();
  ctx.strokeStyle = hsl(state.baseHue, 55, 30);
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(cx0, BODY.y + 2);
  ctx.quadraticCurveTo(BODY.x + BODY.w / 2, BODY.y + 30, cx1, BODY.y + 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  const neckSpan = cx1 - cx0;
  for (let x = cx0 + 4; x <= cx1 - 4; x += 8) {
    const t = (x - cx0) / neckSpan;
    const y = (1 - t) * (1 - t) * (BODY.y + 2) + 2 * (1 - t) * t * (BODY.y + 30) + t * t * (BODY.y + 2);
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x, y + 7);
    ctx.stroke();
  }
  ctx.restore();

  // Hem ribbing.
  ctx.save();
  ctx.strokeStyle = hsl(state.baseHue, 55, 30);
  ctx.lineWidth = 3;
  for (let x = BODY.x + 4; x < BODY.x + BODY.w - 4; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, BODY.y + BODY.h - 26);
    ctx.lineTo(x, BODY.y + BODY.h - 4);
    ctx.stroke();
  }
  ctx.restore();

  // Cuff ribbing at the end of each sleeve.
  ctx.save();
  ctx.lineWidth = 3;
  for (const s of SLEEVES) {
    const dx = s.bx - s.ax;
    const dy = s.by - s.ay;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    ctx.strokeStyle = hsl(state.mismatched ? state.sleeveHue : state.baseHue, 55, 30);
    const hw = SLEEVE_W / 2 - 6;
    ctx.beginPath();
    ctx.moveTo(s.bx + nx * hw, s.by + ny * hw);
    ctx.lineTo(s.bx - nx * hw, s.by - ny * hw);
    ctx.stroke();
  }
  ctx.restore();

  // Outline: wide soft pass under a thin crisp one, so the edge looks
  // stitched rather than vector-drawn.
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.lineWidth = 9;
  ctx.stroke(bodyPath());
  for (const s of SLEEVES) ctx.stroke(sleevePath(s));
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke(bodyPath());
  for (const s of SLEEVES) ctx.stroke(sleevePath(s));
  ctx.restore();
}
