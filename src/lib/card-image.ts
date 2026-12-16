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

/**
 * Looks for one four-cornered patch that stands out from what is around it.
 * Give it a small copy of the photo (about 400 pixels). Returns null when nothing looks like a card.
 */
export function findCard(image: Gray): Quad | null {
  const { width, height } = image;
  const smooth = blur(image, Math.round(Math.max(width, height) / 100));
  const mask = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  let best: { quad: Quad; score: number } | null = null;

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
        if (!best || score > best.score) best = { quad, score };
      }
    }
  }
  return best?.quad ?? null;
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
