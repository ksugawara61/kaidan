// 壁と床の質感の画像（assets/terrain/）を作る。手で描く代わりに、決まった乱数から毎回同じ絵を作る。
//   node apps/mobile/scripts/terrain-textures.mjs
//
// どちらも 64x64 で、32px ごとに面の絵を置く（左上: 床、右上: 壁の側面、左下: 壁の上面、右下: 階段の段）。
// - stone.png: 色。キャラクターのドット絵に合わせて、拡大は最近傍で貼る
// - stone-normal.png: 凹凸（法線）。目地や石の縁がたいまつの光で陰になる
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const TILE = 32;
const SIZE = TILE * 2;
const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/terrain",
);

/** 決まった乱数（mulberry32） */
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const smooth = (t) => t * t * (3 - 2 * t);

/** 端がつながる（タイルとして並べても継ぎ目が出ない）ざらつき */
const noise = (rand, scale) => {
  const n = TILE / scale;
  const grid = Array.from({ length: n * n }, rand);
  const at = (x, y) => grid[(((y % n) + n) % n) * n + (((x % n) + n) % n)];
  return (x, y) => {
    const gx = x / scale;
    const gy = y / scale;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const sx = smooth(gx - x0);
    const sy = smooth(gy - y0);
    const top = at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx;
    const bottom = at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx;
    return top * (1 - sy) + bottom * sy;
  };
};

/**
 * 石を並べた面を作る。stones(x, y) が石の番号と、石の縁からの距離を返す（目地は番号 -1）。
 * 返すのは色（0〜1 の RGB）と高さ（0〜1）
 */
const surface = ({ seed, stones, palette, mortar, grime, contrast = 1 }) => {
  const rand = random(seed);
  const fine = noise(rand, 2);
  const coarse = noise(rand, 8);
  const shade = Array.from(
    { length: 64 },
    () => 1 + (rand() - 0.5) * 0.3 * contrast,
  );
  const hue = Array.from({ length: 64 }, () =>
    Math.floor(rand() * palette.length),
  );
  const pixels = [];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const { id, edge, lit } = stones(x, y);
      const n = fine(x, y) * 0.6 + coarse(x, y) * 0.4;
      if (id < 0) {
        pixels.push({
          rgb: mortar.map((c) => c * (0.8 + n * 0.4)),
          height: 0.05,
        });
        continue;
      }
      // 石の縁は丸く欠けて低く、光の来る側（左上）は明るく、反対側は暗くする
      const bevel = edge === 0 ? 1 + (lit ? 0.18 : -0.3) * contrast : 1;
      const speck = rand() < 0.05 * contrast ? 0.75 : 1;
      const dirt = grime ? grime(x, y, n) : 1;
      const k =
        shade[id % 64] *
        (1 + (n - 0.5) * 0.36 * contrast) *
        bevel *
        speck *
        dirt;
      const base = palette[hue[id % 64]];
      pixels.push({
        rgb: base.map((c) => c * k),
        height: 0.55 + Math.min(edge, 3) * 0.12 + (n - 0.5) * 0.25,
      });
    }
  }
  return pixels;
};

/** 長方形の石を並べる。石の左と上の 1px が目地になる（右隣・下隣の石の目地とつながる） */
const slabs = (list) => (x, y) => {
  const id = list.findIndex(
    ([sx, sy, w, h]) => x >= sx && x < sx + w && y >= sy && y < sy + h,
  );
  const [sx, sy, w, h] = list[id];
  if (x === sx || y === sy) return { id: -1 };
  const left = x - sx - 1;
  const up = y - sy - 1;
  const edge = Math.min(left, sx + w - 1 - x, up, sy + h - 1 - y);
  return { id, edge, lit: left === 0 || up === 0 };
};

/** 床: 大小の敷石を風車状に組む（左上・右上・右下・左下の大きな石と、真ん中の小さな石） */
const floorStones = slabs([
  [0, 0, 20, 14],
  [20, 0, 12, 20],
  [12, 20, 20, 12],
  [0, 14, 12, 18],
  [12, 14, 8, 6],
]);

/** 壁の側面: 煉瓦状に積んだ切り石。8px の段を半分ずつずらす */
const wallStones = (x, y) => {
  const row = Math.floor(y / 8);
  const shift = row % 2 === 0 ? 0 : 8;
  const xx = (x + shift) % TILE;
  const col = Math.floor(xx / 16);
  if (y % 8 === 0 || xx % 16 === 0) return { id: -1 };
  const left = (xx % 16) - 1;
  const right = 15 - (xx % 16);
  const up = (y % 8) - 1;
  const down = 7 - (y % 8);
  return {
    id: 8 + row * 2 + col,
    edge: Math.min(left, right, up, down),
    lit: left === 0 || up === 0,
  };
};

/** 壁の上面: 大きな笠石 3 枚。マスごとに目地で囲まれ、積んだ石の塊の上面に見える */
const capStones = slabs([
  [0, 0, 19, 17],
  [19, 0, 13, 17],
  [0, 17, 32, 15],
]);

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

const faces = [
  {
    at: [0, 0],
    pixels: surface({
      seed: 1,
      stones: floorStones,
      palette: [hex("#857a72"), hex("#7f756f"), hex("#897e75"), hex("#7a7070")],
      mortar: hex("#3d3436"),
      // 床はキャラクターの背景になるので、石の明暗を控えめにする
      contrast: 0.55,
    }),
    bump: 1.2,
  },
  {
    at: [TILE, 0],
    pixels: surface({
      seed: 2,
      stones: wallStones,
      palette: [hex("#a29cae"), hex("#958fa3"), hex("#aaa2ac"), hex("#8f8a9e")],
      mortar: hex("#2b2734"),
      // 下の段ほど湿って暗い（画像の下が壁の下端）
      grime: (_x, y, n) => 1 - Math.max(0, y - 22) * 0.035 * (0.6 + n),
    }),
  },
  {
    at: [0, TILE],
    pixels: surface({
      seed: 3,
      stones: capStones,
      palette: [hex("#7a7486"), hex("#736d80"), hex("#7d7584")],
      mortar: hex("#2e2a36"),
      contrast: 0.7,
    }),
    bump: 1.6,
  },
  {
    at: [TILE, TILE],
    pixels: surface({
      seed: 4,
      // 階段の段: 目地のない一枚の砂岩。段の幅に切り取って貼るので、縦の目地を入れない
      stones: () => ({ id: 50, edge: 3, lit: false }),
      palette: [hex("#c4b096")],
      mortar: hex("#3d3436"),
      contrast: 0.6,
    }),
    bump: 1,
  },
];

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const png = (rgba) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  for (let y = 0; y < SIZE; y++) {
    rgba.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

const color = Buffer.alloc(SIZE * SIZE * 4);
const normal = Buffer.alloc(SIZE * SIZE * 4);
const put = (buf, x, y, rgb) => {
  const i = (y * SIZE + x) * 4;
  rgb.forEach((c, k) => {
    buf[i + k] = Math.max(0, Math.min(255, Math.round(c * 255)));
  });
  buf[i + 3] = 255;
};
for (let i = 0; i < SIZE * SIZE; i++)
  put(normal, i % SIZE, Math.floor(i / SIZE), [0.5, 0.5, 1]);

for (const { at, pixels, bump = 2.2 } of faces) {
  // 高さは面の中で端をつないで微分する（並べたときに継ぎ目で凹凸が切れない）
  const h = (x, y) =>
    pixels[((y + TILE) % TILE) * TILE + ((x + TILE) % TILE)].height;
  pixels.forEach(({ rgb }, i) => {
    const x = i % TILE;
    const y = Math.floor(i / TILE);
    put(color, at[0] + x, at[1] + y, rgb);
    const dx = (h(x + 1, y) - h(x - 1, y)) * bump;
    // 画像の下向きが UV の v の負の向きなので、y の差は符号を返す
    const dy = (h(x, y - 1) - h(x, y + 1)) * bump;
    const len = Math.hypot(dx, dy, 1);
    put(normal, at[0] + x, at[1] + y, [
      (-dx / len + 1) / 2,
      (-dy / len + 1) / 2,
      (1 / len + 1) / 2,
    ]);
  });
}

writeFileSync(resolve(OUT, "stone.png"), png(color));
writeFileSync(resolve(OUT, "stone-normal.png"), png(normal));
