import type { CardLine } from "./card";
// Cleans up a phone photo of a business card before it is read: find the card, straighten it,
// even out the light. Works on plain pixel arrays, so it needs nothing from the browser.
export type Gray = { data: Uint8ClampedArray; width: number; height: number };
export type Point = { x: number; y: number };
/** Top left, top right, bottom right, bottom left. */
export type Quad = [Point, Point, Point, Point];

export function toGray(rgba: Uint8ClampedArray, width: number, height: number): Gray {
  const data = new Uint8ClampedArray(width * height);
  for (let i = 0; i < data.length; i++) data[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return { data, width, height };
}

/** Average of the square around each pixel. */
function blur({ data, width, height }: Gray, radius: number): Uint8ClampedArray {
  const sum = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += data[y * width + x];
      sum[(y + 1) * (width + 1) + x + 1] = sum[y * (width + 1) + x + 1] + row;
    }
  }
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width, x + radius + 1);
      const at = (px: number, py: number) => sum[py * (width + 1) + px];
      out[y * width + x] = (at(right, bottom) - at(left, bottom) - at(right, top) + at(left, top)) / ((right - left) * (bottom - top));
    }
  }
  return out;
}

const percentile = (data: Uint8ClampedArray, share: number) => {
  const counts = new Uint32Array(256);
  for (const v of data) counts[v]++;
  let seen = 0;
  for (let v = 0; v < 256; v++) if ((seen += counts[v]) >= data.length * share) return v;
  return 255;
};

const quadArea = (q: Quad) => Math.abs(q.reduce((sum, p, i) => sum + p.x * q[(i + 1) % 4].y - q[(i + 1) % 4].x * p.y, 0)) / 2;

/** Four-cornered patches that stand out by their brightness. Catches soft edges that lines miss. */
function patches(image: Gray): Quad[] {
  const { width, height } = image;
  const smooth = blur(image, Math.round(Math.max(width, height) / 100));
  const mask = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  const found: { quad: Quad; score: number }[] = [];

  for (const share of [0.3, 0.45, 0.55, 0.65, 0.72, 0.8, 0.87]) {
    const level = percentile(smooth, share);
    for (const lighter of [true, false]) {
      for (let i = 0; i < mask.length; i++) mask[i] = (lighter ? smooth[i] > level : smooth[i] <= level) ? 1 : 0;
      for (let start = 0; start < mask.length; start++) {
        if (!mask[start]) continue;
        let size = 0, top = 1, area = 0, edge = 0;
        const ends = [Infinity, -Infinity, -Infinity, Infinity];
        const quad = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }] as Quad;
        stack[0] = start;
        mask[start] = 0;
        while (top > 0) {
          const at = stack[--top];
          const x = at % width, y = (at / width) | 0;
          area++;
          if (x === 0 || y === 0 || x === width - 1 || y === height - 1) edge++;
          // The corners are the points furthest towards each diagonal.
          if (x + y < ends[0]) { ends[0] = x + y; quad[0] = { x, y }; }
          if (x - y > ends[1]) { ends[1] = x - y; quad[1] = { x, y }; }
          if (x + y > ends[2]) { ends[2] = x + y; quad[2] = { x, y }; }
          if (x - y < ends[3]) { ends[3] = x - y; quad[3] = { x, y }; }
          for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
            if (next >= 0 && next < mask.length && mask[next]) {
              mask[next] = 0;
              stack[top++] = next;
            }
          }
          size++;
        }
        if (size < width * height * 0.08 || size > width * height * 0.9 || edge > (width + height) * 0.1) continue;
        // Close to 1 when the patch fills its four corners, as a rectangle does.
        const fill = area / (quadArea(quad) || 1);
        if (fill < 0.82 || fill > 1.15) continue;
        const score = area * (1 - Math.abs(1 - fill)) ** 6;
        found.push({ quad, score });
      }
    }
  }
  return found.sort((a, b) => b.score - a.score).slice(0, 6).map((f) => f.quad);
}

/** Where brightness changes, and in which direction. */
type Edges = { gx: Float32Array; gy: Float32Array; size: Float32Array; floor: number; width: number; height: number };

function edgesOf(channels: Gray[]): Edges {
  const { width, height } = channels[0];
  const gx = new Float32Array(width * height), gy = new Float32Array(width * height), size = new Float32Array(width * height);
  const steps = new Uint8ClampedArray(width * height);
  // At each point the channel that changes most counts, so a colour edge shows even where the
  // two sides are equally bright.
  for (const channel of channels) {
    const smooth = blur(channel, 1);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        const at = (dx: number, dy: number) => smooth[i + dy * width + dx];
        const across = (at(1, -1) + 2 * at(1, 0) + at(1, 1) - at(-1, -1) - 2 * at(-1, 0) - at(-1, 1)) / 4;
        const down = (at(-1, 1) + 2 * at(0, 1) + at(1, 1) - at(-1, -1) - 2 * at(0, -1) - at(1, -1)) / 4;
        const change = Math.hypot(across, down);
        if (change <= size[i]) continue;
        gx[i] = across;
        gy[i] = down;
        size[i] = steps[i] = change;
      }
    }
  }
  return { gx, gy, size, floor: Math.max(7, percentile(steps, 0.8)), width, height };
}

/** A straight line: every point where x·cos + y·sin = rho. */
type Line = { angle: number; rho: number };

/** The longest straight edges in the picture, found by letting every edge point vote. */
function linesOf({ gx, gy, size, floor, width, height }: Edges): Line[] {
  const reach = Math.ceil(Math.hypot(width, height)), bins = reach + 1;
  const votes = new Float32Array(180 * bins);
  const cos = Array.from({ length: 180 }, (_, a) => Math.cos((a * Math.PI) / 180));
  const sin = Array.from({ length: 180 }, (_, a) => Math.sin((a * Math.PI) / 180));
  for (let i = 0; i < size.length; i++) {
    if (size[i] < floor) continue;
    const x = i % width, y = (i / width) | 0;
    const facing = Math.round((Math.atan2(gy[i], gx[i]) * 180) / Math.PI);
    for (let turn = -4; turn <= 4; turn++) {
      const angle = (((facing + turn) % 180) + 180) % 180;
      const bin = Math.round((x * cos[angle] + y * sin[angle] + reach) / 2);
      votes[angle * bins + bin] += 1;
    }
  }
  const lines: Line[] = [];
  const least = Math.min(width, height) * 0.09;
  while (lines.length < 48) {
    let top = 0;
    for (let i = 1; i < votes.length; i++) if (votes[i] > votes[top]) top = i;
    if (votes[top] < least) break;
    const angle = (top / bins) | 0, rho = (top % bins) * 2 - reach;
    lines.push({ angle, rho });
    // The same edge must not be picked twice. A line turned half way round has its rho mirrored.
    for (let turn = -5; turn <= 5; turn++) {
      const raw = angle + turn, near = ((raw % 180) + 180) % 180;
      const centre = Math.round(((raw === near ? rho : -rho) + reach) / 2);
      for (let b = Math.max(0, centre - 3); b <= Math.min(bins - 1, centre + 3); b++) votes[near * bins + b] = 0;
    }
  }
  return lines;
}

function cross(a: Line, b: Line): Point | null {
  const p = (a.angle * Math.PI) / 180, q = (b.angle * Math.PI) / 180;
  const det = Math.sin(q - p);
  if (Math.abs(det) < 0.3) return null;
  return { x: (a.rho * Math.sin(q) - b.rho * Math.sin(p)) / det, y: (b.rho * Math.cos(p) - a.rho * Math.cos(q)) / det };
}

/** Puts corners in order: clockwise on screen, starting nearest the top left. */
function ordered(points: Point[]): Quad {
  const cx = points.reduce((s, p) => s + p.x, 0) / 4, cy = points.reduce((s, p) => s + p.y, 0) / 4;
  const round = [...points].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const first = round.reduce((best, p, i) => (p.x + p.y < round[best].x + round[best].y ? i : best), 0);
  return [0, 1, 2, 3].map((i) => round[(first + i) % 4]) as Quad;
}

const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// Business cards (3.5 × 2 and 85 × 55 mm), ID and bank cards, square cards, and 3 : 2.
const SHAPES = [1.75, 1.545, 1.586, 1, 1.5];

/** How well four corners explain the edges in the picture. Zero when they plainly do not. */
function judge(edges: Edges, channels: Gray[], quad: Quad): number {
  const { gx, gy, size, floor, width, height } = edges;
  const area = quadArea(quad) / (width * height);
  if (area < 0.09 || area > 0.93) return 0;
  const sides = quad.map((p, i) => length(p, quad[(i + 1) % 4]));
  const across = (sides[0] + sides[2]) / 2, down = (sides[1] + sides[3]) / 2;
  const ratio = Math.max(across, down) / Math.max(1, Math.min(across, down));
  if (ratio > 2.3 || Math.min(sides[0], sides[2]) < Math.max(sides[0], sides[2]) * 0.72 || Math.min(sides[1], sides[3]) < Math.max(sides[1], sides[3]) * 0.72) return 0;

  let total = 0, weakest = 1, contrast = 0;
  for (let side = 0; side < 4; side++) {
    const a = quad[side], b = quad[(side + 1) % 4];
    // Points inwards, because the corners run clockwise.
    const nx = -(b.y - a.y) / sides[side], ny = (b.x - a.x) / sides[side];
    let onEdge = 0, lighter = 0, darker = 0;
    const samples = 40;
    for (let k = 0; k < samples; k++) {
      const t = 0.05 + (0.9 * k) / (samples - 1);
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      for (let off = -2; off <= 2; off++) {
        const px = Math.round(x + nx * off), py = Math.round(y + ny * off);
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        const i = py * width + px;
        if (size[i] >= floor && Math.abs(gx[i] * nx + gy[i] * ny) > 0.85 * size[i]) { onEdge++; break; }
      }
      // A card is lighter or darker than what is around it all along a side.
      const at = (off: number) =>
        Math.min(height - 1, Math.max(0, Math.round(y + ny * off))) * width + Math.min(width - 1, Math.max(0, Math.round(x + nx * off)));
      const into = at(3), outof = at(-3);
      let step = 0;
      for (const { data } of channels) if (Math.abs(data[into] - data[outof]) > Math.abs(step)) step = data[into] - data[outof];
      contrast += Math.min(80, Math.abs(step)) / (samples * 4);
      if (step > 6) lighter++;
      else if (step < -6) darker++;
    }
    const support = (onEdge / samples) * 0.6 + (Math.max(lighter, darker) / samples) * 0.4;
    total += support;
    weakest = Math.min(weakest, support);
  }
  const mean = total / 4;
  if (weakest < 0.35 || mean < 0.55) return 0;
  const known = Math.max(...SHAPES.map((s) => Math.exp(-(((ratio - s) / 0.11) ** 2))));
  // Among outlines that fit, the larger one is the card and the smaller ones are print on it.
  // A shadow has an outline too, but a fainter one than the card that casts it.
  return mean ** 3 * weakest * area ** 1.2 * contrast ** 0.3 * (1 + 0.5 * known);
}

/** Every sensible rectangle that the straight edges can make. */
function rectangles(lines: Line[], width: number, height: number): Quad[] {
  const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 180 - Math.abs(a - b));
  const least = Math.min(width, height) * 0.2;
  const pairs: { a: Line; b: Line; angle: number }[] = [];
  lines.forEach((a, i) => lines.slice(i + 1).forEach((b) => {
    if (apart(a.angle, b.angle) > 14) return;
    const gap = Math.abs(a.rho - (Math.abs(a.angle - b.angle) > 90 ? -b.rho : b.rho));
    if (gap >= least) pairs.push({ a, b, angle: a.angle });
  }));
  const margin = 6;
  const quads: Quad[] = [];
  pairs.forEach((one, i) => pairs.slice(i + 1).forEach((two) => {
    if (apart(one.angle, two.angle) < 65) return;
    const points = [cross(one.a, two.a), cross(one.a, two.b), cross(one.b, two.b), cross(one.b, two.a)];
    if (points.some((p) => !p || p.x < -margin || p.y < -margin || p.x > width + margin || p.y > height + margin)) return;
    quads.push(ordered((points as Point[]).map((p) => ({ x: Math.min(width - 1, Math.max(0, p.x)), y: Math.min(height - 1, Math.max(0, p.y)) }))));
  }));
  return quads;
}

/** Nudges each corner until the outline sits as closely as it can on the card's edges. */
function settle(edges: Edges, channels: Gray[], start: Quad, score: number): Quad {
  let quad = start, best = score;
  for (const step of [4, 2, 1]) {
    for (let corner = 0; corner < 4; corner++) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
        const next = quad.map((p, i) => (i === corner
          ? { x: Math.min(edges.width - 1, Math.max(0, p.x + dx * step)), y: Math.min(edges.height - 1, Math.max(0, p.y + dy * step)) }
          : p)) as Quad;
        const value = judge(edges, channels, next);
        if (value > best) { best = value; quad = next; }
      }
    }
  }
  return quad;
}

/** Fits a straight line to the edge points along each side, then meets the lines at the corners. */
function fit(edges: Edges, quad: Quad): Quad | null {
  const { gx, gy, size, floor, width, height } = edges;
  const lines = quad.map((a, side) => {
    const b = quad[(side + 1) % 4], long = length(a, b) || 1;
    const nx = -(b.y - a.y) / long, ny = (b.x - a.x) / long;
    let points: Point[] = [];
    for (let k = 0; k < 60; k++) {
      const t = 0.08 + (0.84 * k) / 59;
      let best: Point | null = null, strongest = floor;
      for (let off = -5; off <= 5; off++) {
        const x = Math.round(a.x + (b.x - a.x) * t + nx * off), y = Math.round(a.y + (b.y - a.y) * t + ny * off);
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const i = y * width + x;
        if (size[i] >= strongest && Math.abs(gx[i] * nx + gy[i] * ny) > 0.85 * size[i]) { strongest = size[i]; best = { x, y }; }
      }
      if (best) points.push(best);
    }
    let line: { x: number; y: number; dx: number; dy: number } | null = null;
    // Fitted three times, each time without the points that strayed from the last fit.
    for (const stray of [3, 1.8, 1.2]) {
      if (points.length < 12) return null;
      const x = points.reduce((s, p) => s + p.x, 0) / points.length, y = points.reduce((s, p) => s + p.y, 0) / points.length;
      let xx = 0, xy = 0, yy = 0;
      for (const p of points) { xx += (p.x - x) ** 2; xy += (p.x - x) * (p.y - y); yy += (p.y - y) ** 2; }
      const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
      line = { x, y, dx: Math.cos(angle), dy: Math.sin(angle) };
      points = points.filter((p) => Math.abs((p.x - x) * line!.dy - (p.y - y) * line!.dx) <= stray);
    }
    return line;
  });
  const corners = lines.map((two, i) => {
    const one = lines[(i + 3) % 4];
    if (!one || !two) return null;
    const det = one.dx * two.dy - one.dy * two.dx;
    if (Math.abs(det) < 0.3) return null;
    const t = ((two.x - one.x) * two.dy - (two.y - one.y) * two.dx) / det;
    const x = one.x + one.dx * t, y = one.y + one.dy * t;
    return Math.hypot(x - quad[i].x, y - quad[i].y) > 14 ? null : { x: Math.min(width - 1, Math.max(0, x)), y: Math.min(height - 1, Math.max(0, y)) };
  });
  return corners.every(Boolean) ? (corners as Quad) : null;
}

/**
 * Looks for the outline of a card: straight edges that close into a rectangle, favouring the
 * usual card shapes. Give it a small copy of the photo (about 400 pixels), with its colour
 * channels in `tints` if there are any. Null when unsure.
 */
export function findCard(image: Gray, tints: Gray[] = []): Quad | null {
  const channels = [image, ...tints];
  const edges = edgesOf(channels);
  const candidates = [...rectangles(linesOf(edges), image.width, image.height), ...patches(image).map((q) => ordered(q))];
  const ranked = candidates.map((quad) => ({ quad, score: judge(edges, channels, quad) })).filter((c) => c.score > 0).sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  let best = ranked[0];
  for (const c of ranked.slice(0, 5)) {
    const quad = settle(edges, channels, c.quad, c.score);
    const score = judge(edges, channels, quad);
    if (score > best.score) best = { quad, score };
  }
  const fitted = fit(edges, best.quad);
  return fitted && judge(edges, channels, fitted) > best.score * 0.85 ? fitted : best.quad;
}

/** Solves for the eight numbers that map the flat card back onto the four corners in the photo. */
function homography(width: number, height: number, quad: Quad) {
  const from = [[0, 0], [width, 0], [width, height], [0, height]];
  const rows = from.flatMap(([u, v], i) => [
    [u, v, 1, 0, 0, 0, -u * quad[i].x, -v * quad[i].x, quad[i].x],
    [0, 0, 0, u, v, 1, -u * quad[i].y, -v * quad[i].y, quad[i].y],
  ]);
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let r = col + 1; r < 8; r++) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    for (let r = 0; r < 8; r++) {
      if (r === col || !rows[col][col]) continue;
      const factor = rows[r][col] / rows[col][col];
      for (let c = col; c < 9; c++) rows[r][c] -= factor * rows[col][c];
    }
  }
  return rows.map((row, i) => row[8] / row[i]);
}

/** Cuts the four corners out of the photo and lays them flat, large enough to read. */
export function flatten(image: Gray, quad: Quad): Gray {
  const side = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const across = Math.max(side(quad[0], quad[1]), side(quad[3], quad[2]), 1);
  const down = Math.max(side(quad[0], quad[3]), side(quad[1], quad[2]), 1);
  // Small print reads better with the card about 1600 pixels long.
  const scale = 1600 / Math.max(across, down);
  const width = Math.round(across * scale), height = Math.round(down * scale);
  const [a, b, c, d, e, f, g, h] = homography(width, height, quad);
  const data = new Uint8ClampedArray(width * height);
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width; u++) {
      const w = g * u + h * v + 1;
      const x = Math.min(image.width - 1.001, Math.max(0, (a * u + b * v + c) / w));
      const y = Math.min(image.height - 1.001, Math.max(0, (d * u + e * v + f) / w));
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
      const at = y0 * image.width + x0;
      data[v * width + u] =
        (image.data[at] * (1 - fx) + image.data[at + 1] * fx) * (1 - fy) +
        (image.data[at + image.width] * (1 - fx) + image.data[at + image.width + 1] * fx) * fy;
    }
  }
  return { data, width, height };
}

/** Dark text on an even white background, whatever the card's colours and the light in the room. */
export function clean(image: Gray): Gray {
  const { width, height } = image;
  const dark = percentile(image.data, 0.5) < 115;
  // A touch of smoothing: camera grain reads as hundreds of tiny letters.
  const smooth = blur(image, 1);
  const upright = dark ? smooth.map((v) => 255 - v) : smooth;
  const paper = blur({ data: upright, width, height }, Math.round(height / 12));
  const even = new Uint8ClampedArray(upright.length);
  for (let i = 0; i < even.length; i++) even[i] = (220 * upright[i]) / Math.max(1, paper[i]);
  const ink = percentile(even, 0.02), page = percentile(even, 0.6);
  for (let i = 0; i < even.length; i++) even[i] = (255 * (even[i] - ink)) / Math.max(40, page - ink);
  return { data: even, width, height };
}

/** The picture turned clockwise by this many quarters. */
export function turn({ data, width, height }: Gray, quarters: number): Gray {
  if (quarters % 4 === 0) return { data, width, height };
  const sideways = quarters % 2 === 1;
  const w = sideways ? height : width, h = sideways ? width : height;
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [u, v] = quarters % 4 === 1 ? [height - 1 - y, x] : quarters % 4 === 2 ? [width - 1 - x, height - 1 - y] : [y, width - 1 - x];
      out[v * w + u] = data[y * width + x];
    }
  }
  return { data: out, width: w, height: h };
}

/** How much of a reading looks like real words. Text read sideways or upside down scores very little. */
const worth = (lines: CardLine[]) =>
  lines.flatMap((l) => l.words).reduce((sum, w) => sum + (w.sure >= 60 ? (w.text.match(/[A-Za-z0-9]/g)?.length ?? 0) * (w.sure - 50) : 0), 0);

const clear = (lines: CardLine[]) => {
  const words = lines.flatMap((l) => l.words);
  return words.length >= 4 && words.filter((w) => w.sure >= 70).length / words.length >= 0.6;
};

/** A half-size copy, four times quicker to read. */
function half({ data, width, height }: Gray): Gray {
  const w = width >> 1, h = height >> 1;
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = 2 * y * width + 2 * x;
      out[y * w + x] = (data[at] + data[at + 1] + data[at + width] + data[at + width + 1]) / 4;
    }
  }
  return { data: out, width: w, height: h };
}

/** Reads a flattened card, trying the other ways up when it does not read well as it lies. */
export async function readUpright(card: Gray, read: (image: Gray) => Promise<CardLine[]>): Promise<CardLine[]> {
  const first = await read(card);
  if (clear(first)) return first;
  // Which way up is found on small copies, then only that one is read in full.
  const small = half(card);
  let best = { quarters: 0, worth: worth(await read(small)) };
  // A card that lies taller than wide is most likely on its side.
  for (const quarters of card.height > card.width ? [1, 3, 2] : [2, 1, 3]) {
    const lines = await read(turn(small, quarters));
    if (worth(lines) > best.worth) best = { quarters, worth: worth(lines) };
    if (quarters === best.quarters && clear(lines)) break;
  }
  return best.quarters ? read(turn(card, best.quarters)) : first;
}

/**
 * Reads the card inside these corners. If that reads badly the corners were probably wrong,
 * so the whole photo is read as well and the better of the two is kept.
 */
export async function readCard(photo: Gray, quad: Quad, read: (image: Gray) => Promise<CardLine[]>): Promise<CardLine[]> {
  const lines = await readUpright(flatten(photo, quad), read);
  const right = photo.width - 1, bottom = photo.height - 1;
  if (clear(lines) || quadArea(quad) > right * bottom * 0.95) return lines;
  const whole = await readUpright(flatten(photo, [{ x: 0, y: 0 }, { x: right, y: 0 }, { x: right, y: bottom }, { x: 0, y: bottom }]), read);
  return worth(whole) > worth(lines) ? whole : lines;
}
