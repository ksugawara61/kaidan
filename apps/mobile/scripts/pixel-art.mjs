// ドット絵を部品から描くための共通の道具（hero・enemy・item の各スクリプトが使う）。
// 1 コマは 32x32。部品（形と色）を奥から順に塗り、縁に明暗を付け、外側を黒い輪郭で囲む。
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

export const CELL = 32;

export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
/** 影・地・明るい面・一番明るい所（たいまつの色を少し混ぜる）の 4 色 */
export const ramp = (...colors) => colors.map(hex);

export const OUTLINE = hex("#120c16");
export const MATERIALS = {
  steel: ramp("#3a3f55", "#6a7490", "#a6b0c8", "#f1e2c6"),
  dark: ramp("#14141e", "#1f2130", "#2c2f44", "#3c4058"),
  cape: ramp("#4a1a2a", "#7c2a3c", "#a8404c", "#e07a60"),
  plume: ramp("#6a1c24", "#a8303a", "#d8504a", "#ffa070"),
  leather: ramp("#331f17", "#5a3824", "#86562f", "#b8844c"),
  gold: ramp("#5e3e12", "#a8781e", "#e0b444", "#fff2a8"),
  blade: ramp("#525c72", "#97a3bb", "#dbe3f0", "#ffffff"),
  shield: ramp("#1d2f5c", "#2c4a90", "#4670c0", "#9ac0f2"),
  wood: ramp("#3a2416", "#5c3a22", "#7e5432", "#a8784a"),
};

// ---- 形（mask） ------------------------------------------------------------

export const rect = (x0, y0, x1, y1) => (x, y) =>
  x >= x0 && x <= x1 && y >= y0 && y <= y1;
export const ellipse = (cx, cy, rx, ry) => (x, y) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
export const union =
  (...shapes) =>
  (x, y) =>
    shapes.some((s) => s(x, y));
export const minus = (a, b) => (x, y) => a(x, y) && !b(x, y);
export const shift = (shape, dx, dy) => (x, y) => shape(x - dx, y - dy);
/** 上ほど狭い台形（マント） */
export const flare = (top, bottom, x0, x1, spread) => (x, y) =>
  y >= top &&
  y <= bottom &&
  x >= x0 - ((y - top) * spread) / (bottom - top) &&
  x <= x1 + ((y - top) * spread) / (bottom - top);
/** 太さ w の線分（剣の刃など） */
export const segment = (ax, ay, bx, by, w) => (x, y) => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(
    0,
    Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) <= w / 2;
};

/**
 * 部品。shape の中を material の色で塗る。round なら丸みのある物として横方向にも陰を付ける。
 * line なら、先に描いた部品と接する縁に暗い線を引く。texture は (x, y, 段) から段を返す模様
 */
export const part = (material, shape, options = {}) => ({
  material,
  shape,
  ...options,
});

/** 足元（ox, oy）を中心に s 倍する（大きい敵・小さい敵を同じ形から作る） */
export const scale =
  (shape, s, ox = 16, oy = 31) =>
  (x, y) =>
    shape(ox + (x - ox) / s, oy + (y - oy) / s);

/** 菱形（宝石・紋・きらめき） */
export const diamond = (cx, cy, r) => (x, y) =>
  Math.abs(x - cx) + Math.abs(y - cy) <= r;

/**
 * 部品がコマ（32x32）の外へはみ出すドットの数。外側の黒い輪郭の分、縁から 1 ドット空ける。
 * 振りかぶり・振り下ろしで、長い武器の先がコマの外で切れないかを確かめるのに使う
 */
export const overflow = (parts) => {
  let n = 0;
  for (let y = -16; y < CELL + 16; y++)
    for (let x = -16; x < CELL + 16; x++) {
      if (x >= 1 && y >= 1 && x < CELL - 1 && y < CELL - 1) continue;
      if (parts.some((q) => q.shape(x + 0.5, y + 0.5))) n++;
    }
  return n;
};

// ---- 塗り ------------------------------------------------------------------

/** 部品を順に塗る。返すのは 1 コマの色（RGBA）と、どの部品で塗ったか。size はコマの一辺（ボスは 64） */
export const paint = (parts, size = CELL) => {
  const px = Array.from({ length: size * size }, () => null);
  const owner = Array.from({ length: size * size }, () => -1);
  const at = (x, y) => y * size + x;
  parts.forEach((p, n) => {
    const inside = (x, y) =>
      x >= 0 && y >= 0 && x < size && y < size && p.shape(x + 0.5, y + 0.5);
    let [x0, x1] = [size, 0];
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (inside(x, y)) [x0, x1] = [Math.min(x0, x), Math.max(x1, x)];
    const r =
      typeof p.material === "string" ? MATERIALS[p.material] : p.material;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (!inside(x, y)) continue;
        let tone = 1;
        if (p.blade) {
          const { px: sx, py: sy, hx, hy, ux, uy } = p.blade;
          const across = (x + 0.5 - hx) * sx + (y + 0.5 - hy) * sy;
          const along = (x + 0.5 - hx) * ux + (y + 0.5 - hy) * uy;
          tone = along > 10.5 ? 3 : across < 0 ? 2 : 1;
        } else if (!p.flat) {
          const lit = !inside(x - 1, y) || !inside(x, y - 1);
          const corner = !inside(x - 1, y - 1) && lit;
          const shaded = !inside(x + 1, y) || !inside(x, y + 1);
          const t = (x - x0) / Math.max(1, x1 - x0);
          if (p.round && t > 0.72) tone = 0;
          if (p.round && t < 0.3) tone = 2;
          if (shaded) tone = 0;
          if (lit) tone = corner ? 3 : 2;
        } else if (p.light !== undefined) tone = p.light;
        // 毛並み・鎖帷子・鱗などの模様（明るさの段をずらす）
        if (p.texture) tone = Math.max(0, Math.min(3, p.texture(x, y, tone)));
        px[at(x, y)] = r[tone];
        owner[at(x, y)] = n;
      }
    // 手前の部品の、先に塗った部品と接する縁を暗くする
    if (!p.line) return;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (owner[at(x, y)] !== n) continue;
        const touches = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) return false;
          const o = owner[at(nx, ny)];
          return o >= 0 && o < n && parts[o].material !== p.material;
        });
        if (touches && !p.blade)
          px[at(x, y)] = r[0].map((v) => Math.round(v * 0.6));
      }
  });
  // 外側を黒い輪郭で囲む
  const out = px.slice();
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (px[at(x, y)]) continue;
      const near = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => {
        const [nx, ny] = [x + dx, y + dy];
        return nx >= 0 && ny >= 0 && nx < size && ny < size && px[at(nx, ny)];
      });
      if (near) out[at(x, y)] = OUTLINE;
    }
  return out;
};

// ---- 書き出す ----------------------------------------------------------------

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

/**
 * コマ（paint の結果）を cols 列に並べて PNG に書く。rows[r][c] が r 段 c 列目のコマ。
 * mirror の段は左右反転して置く。zoom 倍に広げて書く（1 ドットを zoom×zoom の正方形に）。cell はコマの一辺
 */
export const writeSheet = (path, rows, cols, zoom = 1, cell = CELL) => {
  const size = cell * zoom;
  const width = size * cols;
  const height = size * rows.length;
  const sheet = Buffer.alloc(width * height * 4);
  rows.forEach(({ cells, mirror }, row) =>
    cells.forEach((frame, col) => {
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const [cx, cy] = [Math.floor(x / zoom), Math.floor(y / zoom)];
          const c = frame[cy * cell + (mirror ? cell - 1 - cx : cx)];
          if (!c) continue;
          const i = ((row * size + y) * width + col * size + x) * 4;
          sheet.set([...c, 255], i);
        }
    }),
  );
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++)
    sheet.copy(
      raw,
      y * (width * 4 + 1) + 1,
      y * width * 4,
      (y + 1) * width * 4,
    );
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

/** x0〜x1・y0〜y1 のピクセルをちょうど塗る長方形（rect は右と下の端のピクセルを含まない） */
export const box = (x0, y0, x1, y1) => rect(x0, y0, x1 + 1, y1 + 1);
