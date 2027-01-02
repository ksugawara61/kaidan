// 敵の色と模様。Dungeon Crawl の絵を手本に、彩度を抑えた土・肉・鉄の色を使う。
// 色は pixel-art.mjs の ramp（影・地・明るい面・一番明るい所の 4 段）で書く。
import { ramp } from "../pixel-art.mjs";

export const C = {
  // 肌
  skin: ramp("#5e3424", "#9a6046", "#c88c68", "#ecbc94"),
  pale: ramp("#6a6470", "#a8a2a8", "#d6d0cc", "#fff8ec"),
  goblin: ramp("#28361a", "#4c6230", "#768c44", "#b4c47a"),
  orc: ramp("#3e3a22", "#6e6a3a", "#98925a", "#ccc492"),
  ogre: ramp("#5a3a2a", "#94664c", "#c49270", "#ecc29c"),
  // 毛・甲羅・粘液
  rat: ramp("#3a3236", "#625458", "#8e7c80", "#bcaaac"),
  pink: ramp("#6a3440", "#a85e68", "#d88c90", "#f8c0b8"),
  bat: ramp("#241c1a", "#4a3a34", "#76604e", "#a68e74"),
  membrane: ramp("#3a2424", "#64403a", "#8a6050", "#b48a72"),
  jelly: ramp("#0e3a34", "#1e6a58", "#3aa084", "#a8f0d4"),
  roach: ramp("#2a1408", "#5a3214", "#8a5a24", "#c8944a"),
  spider: ramp("#2a1a22", "#5a3a46", "#8a5e66", "#c09494"),
  ghost: ramp("#122a4a", "#22508a", "#4884c4", "#b8e0ff"),
  // 布・革・金属
  rag: ramp("#2e2418", "#4e3e2a", "#72603e", "#a08c62"),
  leather: ramp("#2a1810", "#4e301c", "#76482a", "#a8723e"),
  hood: ramp("#2e3650", "#56627e", "#7e8cac", "#b8c4e0"),
  robe: ramp("#1e1430", "#3a2858", "#584080", "#9078b8"),
  shroud: ramp("#34402f", "#5e7058", "#8a9e7c", "#c4d6b0"),
  mail: ramp("#2a2c34", "#565c68", "#8a909c", "#d0d4dc"),
  plate: ramp("#0e0e14", "#1e1e2a", "#343444", "#5c5c74"),
  cape: ramp("#2a0a10", "#4e141e", "#7a2030", "#b04048"),
  fur: ramp("#3a2a1a", "#6a4c2c", "#94703e", "#c49c62"),
  tunic: ramp("#3a2412", "#6a4220", "#94602e", "#c08a4a"),
  trousers: ramp("#141c34", "#243258", "#384a7e", "#5e74aa"),
  apron: ramp("#6a6050", "#a49a84", "#d0c8b0", "#f4eedc"),
  cap: ramp("#1a3220", "#2a5032", "#3e7448", "#70a87a"),
  hair: ramp("#1a0e0a", "#3a1e12", "#5e3220", "#8c5636"),
  red: ramp("#4a120c", "#7e2014", "#b03a22", "#e0704a"),
  bone: ramp("#6e6656", "#b0a68e", "#dcd2b8", "#fffaea"),
  wood: ramp("#2e1c10", "#52341e", "#7a5030", "#a8784a"),
  steel: ramp("#343a4a", "#646e84", "#a0aabe", "#eef0f4"),
  gold: ramp("#5e3e12", "#a8781e", "#e0b444", "#fff2a8"),
  // ボス（岩角の獣・灰の竜）
  hide: ramp("#3a2c22", "#66503c", "#8e7458", "#b89c7a"),
  hideDark: ramp("#261c16", "#46362a", "#66503e", "#8a7058"),
  rock: ramp("#2e2e34", "#55565e", "#80828a", "#b4b6bc"),
  boneDark: ramp("#4a4438", "#7a7060", "#a49a84", "#ccc2a8"),
  scale: ramp("#2e2b2e", "#585052", "#857a76", "#b8aca4"),
  scaleDark: ramp("#1e1c1e", "#3c3638", "#5a5252", "#7a706c"),
  belly: ramp("#4e4034", "#80705a", "#ae9c7e", "#dccca6"),
  wing: ramp("#2a1a1a", "#4a2e2c", "#6e4840", "#9a6c5e"),
  wingDark: ramp("#1a1010", "#2e1e1e", "#46302e", "#62463e"),
  // 苔の大蛙
  toad: ramp("#24301e", "#485a34", "#6e844a", "#a2b270"),
  toadDark: ramp("#18201a", "#30402a", "#4a5e3a", "#6e8454"),
  toadBelly: ramp("#5a5a3a", "#8e8c5e", "#bab68a", "#e2dcb4"),
  moss: ramp("#143a1c", "#2a6a30", "#4a9a44", "#8ad070"),
  // 霜の大狼
  frost: ramp("#3e4a5e", "#7a8ca6", "#b4c6dc", "#eaf4ff"),
  frostDark: ramp("#263040", "#4a5a72", "#72849e", "#a2b4cc"),
  ice: ramp("#4a7ea8", "#8cc4ea", "#c8ecff", "#ffffff"),
  // 光るもの（flat で塗る）
  eye: ramp("#ffe070", "#ffe070", "#ffe070", "#ffffff"),
  glow: ramp("#ff4030", "#ff5040", "#ff7060", "#ffd0b0"),
  iceGlow: ramp("#60d0ff", "#80dcff", "#b0ecff", "#ffffff"),
  orb: ramp("#3a68c8", "#6aa0ff", "#b0d4ff", "#ffffff"),
  dark: ramp("#0c0a0e", "#16121a", "#221c26", "#30283a"),
  flame: ramp("#a02810", "#e05a1c", "#ff9a30", "#fff0a0"),
};

/** 座標から決まる 0〜1 の値（模様のむらに使う。毎回同じ絵になる） */
const noise = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** 模様。part の texture に渡す。(x, y, 段) から段を返す */
export const T = {
  /** 毛並み: ところどころ暗い毛と明るい毛 */
  fur: (x, y, t) => {
    const n = noise(x, y);
    return n < 0.22 ? t - 1 : n > 0.9 ? t + 1 : t;
  },
  /** 鎖帷子: 1 つおきの明るい輪 */
  mail: (x, y, t) => ((x + y) % 2 === 0 ? Math.max(t, 2) : Math.min(t, 1)),
  /** 鱗・甲羅の節: 斜めにずれた暗い筋 */
  plates: (x, y, t) => ((x + Math.floor(y / 2) * 2) % 4 === 0 ? t - 1 : t),
  /** 布のひだ: 縦の暗い筋 */
  folds: (x, y, t) => (x % 3 === 0 && noise(x, 0) > 0.3 ? t - 1 : t),
  /** まだら: 肌や粘液のむら */
  mottled: (x, y, t) => {
    const n = noise(Math.floor(x / 2), Math.floor(y / 2));
    return n < 0.25 ? t - 1 : t;
  },
};
