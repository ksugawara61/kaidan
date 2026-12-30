// 店の風呂敷（3 × 3 マス）の絵（assets/terrain/furoshiki.png）を作る。手で描く代わりに、決まった式から毎回同じ絵を作る。
//   node apps/mobile/scripts/furoshiki-texture.mjs
//
// 48x48（1 マス 16px）の 1 枚の布。緑の地に白い唐草（渦巻きとつる）を描き、縁を濃い緑で囲む。
// 床の石と見分けやすいよう色を変え、拡大は最近傍で貼ってドット絵にそろえる
import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const CELL = 16;
const SIZE = CELL * 3;
const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../assets/terrain/furoshiki.png",
);

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const GROUND = hex("#2f7a4a");
const GROUND_DARK = hex("#286a40");
const VINE = hex("#e8efe2");
const VINE_SHADE = hex("#b8c9b4");
const BORDER = hex("#16402a");
const STITCH = hex("#d9c27a");

/** 布の地。1px ごとに縦糸・横糸の明暗を少し付けて、石の床と違う手触りにする */
const ground = (x, y) => ((x + y) % 2 === 0 ? GROUND : GROUND_DARK);

const pixels = Array.from({ length: SIZE * SIZE }, (_, i) =>
  ground(i % SIZE, Math.floor(i / SIZE)),
);
const put = (x, y, rgb) => {
  const px = Math.round(x);
  const py = Math.round(y);
  if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) return;
  pixels[py * SIZE + px] = rgb;
};

/** 唐草の渦巻き。中心 (cx, cy) から外へ巻く。flip なら逆に巻く */
const swirl = (cx, cy, flip) => {
  for (let t = 1.2; t < Math.PI * 2.6; t += 0.02) {
    const r = 0.68 * t;
    const a = flip ? -t : t;
    put(cx + Math.cos(a) * r, cy + Math.sin(a) * r, VINE);
  }
  // 渦の芯に影を 1 つ置いて、白い線を少し浮かせる
  put(cx + 1, cy + 1, VINE_SHADE);
};

/** 渦巻きどうしをつなぐつる（ゆるい S 字） */
const vine = (x0, y0, x1, y1) => {
  for (let t = 0; t <= 1; t += 0.01) {
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI * 2) * 1.5;
    put(x, y, VINE);
  }
};

// 1 マスに 1 つの渦巻き。隣のマスとは向きを変え、つるでつなぐ
const centers = [0, 1, 2].flatMap((row) =>
  [0, 1, 2].map((col) => ({
    x: col * CELL + 8,
    y: row * CELL + 8,
    flip: (row + col) % 2 === 1,
  })),
);
for (const c of centers) {
  const right = centers.find((d) => d.x === c.x + CELL && d.y === c.y);
  const down = centers.find((d) => d.x === c.x && d.y === c.y + CELL);
  if (right) vine(c.x + 5, c.y + 2, right.x - 5, right.y - 2);
  if (down) vine(c.x - 2, c.y + 5, down.x + 2, down.y - 5);
}
for (const c of centers) swirl(c.x, c.y, c.flip);

// 縁: 外の 2px を濃い緑、その内側に金の縫い目（2px おき）
for (let i = 0; i < SIZE; i++) {
  for (const d of [0, 1]) {
    put(i, d, BORDER);
    put(i, SIZE - 1 - d, BORDER);
    put(d, i, BORDER);
    put(SIZE - 1 - d, i, BORDER);
  }
  if (i >= 3 && i <= SIZE - 4 && i % 2 === 1) {
    put(i, 3, STITCH);
    put(i, SIZE - 4, STITCH);
    put(3, i, STITCH);
    put(SIZE - 4, i, STITCH);
  }
}

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header.set([8, 6, 0, 0, 0], 8);
const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
pixels.forEach((rgb, i) => {
  const y = Math.floor(i / SIZE);
  const o = y * (SIZE * 4 + 1) + 1 + (i % SIZE) * 4;
  raw.set([...rgb, 255], o);
});
writeFileSync(
  OUT,
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]),
);
