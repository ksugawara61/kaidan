// アプリのアイコン（iOS のアプリアイコンと、web の「ホーム画面に追加」用）を作る。
//   node apps/mobile/scripts/app-icon.mjs
//
// 32x32 のドット絵を決まった規則で描き、最近傍で 1024px に広げてから、各サイズへ面積平均で縮める。
// 絵: 石壁にあいたアーチの入口と、その奥へ下りていく階段。下からたいまつの明かりが漏れる。
// iOS は角を丸く切り抜き、透明を許さないので、全面を塗った RGB で書き出す。
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const GRID = 32;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** 決まった乱数（mulberry32） */
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const PALETTE = {
  night: hex("#0b0b10"),
  wall: hex("#262633"),
  wallLight: hex("#2e2e3d"),
  mortar: hex("#17171f"),
  stone: hex("#6d6a78"),
  stoneLight: hex("#9a96a6"),
  stoneDark: hex("#45434f"),
  dark: hex("#07070b"),
  step: hex("#7a5a40"),
  stepShade: hex("#2a2430"),
  stepLit: hex("#d9a45a"),
  glow: hex("#ff9a3c"),
  glowCore: hex("#ffd27a"),
};

// アーチの入口: 中心 (CX, CY) の半円と、その下の柱。内側が穴。
const CX = 16;
const CY = 14;
const INNER = 7;
const OUTER = 10;
const GROUND = 28;

const inArch = (x, y, r) => {
  const dx = x + 0.5 - CX;
  const dy = y + 0.5 - CY;
  if (y + 0.5 < CY) return dx * dx + dy * dy <= r * r;
  return Math.abs(dx) <= r && y < GROUND;
};

// 階段: 入口の左上から右下へ、1 段 3px で下りていく
const STEP = 3;
const stairTop = (x) => CY + 2 + STEP * Math.floor((x - (CX - INNER)) / STEP);

const draw = () => {
  const rand = random(7);
  const px = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const n = rand();
      let c;
      if (inArch(x, y, INNER)) {
        // 穴の中: 右下の奥から明かりが漏れる。段の踏み面と蹴込みが明かりを受ける
        const top = stairTop(x);
        const reach =
          Math.hypot(x + 0.5 - (CX + INNER), (y + 0.5 - GROUND) * 1.3) /
          (INNER * 2.2);
        const light = Math.max(0, 1 - reach);
        const riser =
          (x - (CX - INNER)) % STEP === STEP - 1 && y > top && y <= top + STEP;
        if (y === top)
          c = mix(PALETTE.step, PALETTE.stepLit, Math.min(1, light * 1.4));
        else if (riser)
          c = mix(PALETTE.stepShade, PALETTE.stepLit, Math.min(1, light * 1.1));
        else if (y > top)
          c = mix(PALETTE.stepShade, PALETTE.step, Math.min(1, light * 1.2));
        else
          c = mix(PALETTE.dark, PALETTE.glow, Math.min(1, light * light * 1.1));
      } else if (inArch(x, y, OUTER)) {
        // 石の縁: 左上を明るく、右下を暗く。石の継ぎ目を少し入れる
        const dx = x + 0.5 - CX;
        const dy = y + 0.5 - CY;
        const edge = y + 0.5 < CY ? Math.hypot(dx, dy) : Math.abs(dx);
        const angle = Math.atan2(dy, dx);
        const seam =
          y + 0.5 < CY
            ? Math.abs(Math.sin(angle * 4)) < 0.18
            : (y - CY) % 4 === 3;
        if (seam) c = PALETTE.stoneDark;
        else if (edge > OUTER - 1)
          c = dx < 0 ? PALETTE.stone : PALETTE.stoneDark;
        else if (edge < INNER + 1)
          c =
            dx < 0
              ? PALETTE.stoneDark
              : mix(
                  PALETTE.stone,
                  PALETTE.glow,
                  Math.max(0, (y - CY) / (GROUND - CY)) * 0.4,
                );
        else c = n < 0.3 ? PALETTE.stoneLight : PALETTE.stone;
      } else if (y >= GROUND) {
        // 手前の床
        c =
          (x + (y - GROUND) * 2) % 8 === 0
            ? PALETTE.mortar
            : n < 0.5
              ? PALETTE.wall
              : PALETTE.wallLight;
      } else {
        // 石壁: 8x4 のレンガを互い違いに
        const row = Math.floor(y / 4);
        const bx = (x + (row % 2) * 4) % 8;
        c =
          y % 4 === 3 || bx === 7
            ? PALETTE.mortar
            : n < 0.25
              ? PALETTE.wallLight
              : PALETTE.wall;
        c = mix(
          c,
          PALETTE.night,
          Math.min(1, Math.hypot(x - CX, y - CY) / 22) * 0.7,
        );
      }
      px.push(c);
    }
  }
  return px;
};

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const png = (size, rgb) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

/** ドット絵を size px に描く。1 マスに入る面積で色を混ぜる */
const render = (px, size) => {
  const out = Buffer.alloc(size * size * 3);
  const cell = size / GRID;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      let total = 0;
      const gx0 = x / cell;
      const gy0 = y / cell;
      for (let gy = Math.floor(gy0); gy < Math.ceil((y + 1) / cell); gy++) {
        for (let gx = Math.floor(gx0); gx < Math.ceil((x + 1) / cell); gx++) {
          const w =
            (Math.min(gx + 1, (x + 1) / cell) - Math.max(gx, gx0)) *
            (Math.min(gy + 1, (y + 1) / cell) - Math.max(gy, gy0));
          const c = px[gy * GRID + gx];
          for (let i = 0; i < 3; i++) sum[i] += c[i] * w;
          total += w;
        }
      }
      for (let i = 0; i < 3; i++)
        out[(y * size + x) * 3 + i] = Math.round(sum[i] / total);
    }
  }
  return out;
};

const px = draw();
const write = (path, size) => {
  mkdirSync(dirname(resolve(ROOT, path)), { recursive: true });
  writeFileSync(resolve(ROOT, path), png(size, render(px, size)));
};
// iOS アプリ（Expo の icon）
write("assets/icon.png", 1024);
// web: 「ホーム画面に追加」・manifest・タブのアイコン
write("public/apple-touch-icon.png", 180);
write("public/icon-192.png", 192);
write("public/icon-512.png", 512);
write("public/favicon.png", 32);
