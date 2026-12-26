// 道中の絵（地形のタイル・背景・鳥居）を 1 ピクセルずつ塗るための道具。
// キャラのような部品の組み合わせは apps/mobile/scripts/pixel-art.mjs の paint を使い、
// ここは決まった大きさに縛られない平たい絵（タイル・背景）を描く。
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));

/** 決まった種から同じ並びを返す乱数（絵を作り直しても同じ絵になる） */
export const random = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** w x h の透明な絵。set で 1 点、fill で長方形（右下端を含む）を塗る */
export const canvas = (w, h) => {
  const px = new Uint8Array(w * h * 4);
  const set = (x, y, c, a = 255) => {
    if (x < 0 || y < 0 || x >= w || y >= h || !c) return;
    px.set([...c, a], (y * w + x) * 4);
  };
  const get = (x, y) =>
    x < 0 || y < 0 || x >= w || y >= h || px[(y * w + x) * 4 + 3] === 0
      ? undefined
      : Array.from(px.slice((y * w + x) * 4, (y * w + x) * 4 + 3));
  const fill = (x0, y0, x1, y1, c) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  /** 塗った所の外側 1 ピクセルを輪郭の色で囲む */
  const outline = (c) => {
    const edges = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (
          !get(x, y) &&
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dx, dy]) => get(x + dx, y + dy))
        )
          edges.push([x, y]);
    edges.forEach(([x, y]) => set(x, y, c));
  };
  /** 別の絵（cells: 1 コマの色の配列）を (ox, oy) に置く。mirror なら左右反転 */
  const blit = (cell, size, ox, oy, mirror = false) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const c = cell[y * size + (mirror ? size - 1 - x : x)];
        if (c) set(ox + x, oy + y, c);
      }
  };
  return { w, h, px, set, get, fill, outline, blit };
};

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

export const writePng = (path, { w, h, px }) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++)
    Buffer.from(px.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  writeFileSync(
    path,
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(raw, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
};
