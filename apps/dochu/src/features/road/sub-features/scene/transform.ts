import type { Box, Enemy, GameState, Player, Stage } from "@kaidan/dochu-core";

/** 1 枚の絵の切り出し元（sx, sy, sw, sh）と置き場所（x, y）。Skia の Atlas にそのまま渡す */
export type SpriteView = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  x: number;
  y: number;
};

/** 画面に描く物。座標はすべて面の px で、scale 倍して画面に描く */
export type SceneView = {
  scale: number;
  /** 縦長の画面で、面を上下の真ん中に置くためのずらし（画面の px） */
  top: number;
  width: number;
  height: number;
  camera: number;
  torii: SpriteView[];
  kobans: SpriteView[];
  enemies: SpriteView[];
  hero: SpriteView[];
  shuriken: SpriteView[];
  /** 刀の軌跡（SVG のパス）。振っていないときは空 */
  slash: string;
};

/** 縦に見せるのは 14 マス（224px）。画面の高さに合わせて拡大する */
const VIEW_HEIGHT = 224;
/** 横に最低限見せる幅（20 マス）。縦長の画面ではこれが収まるまで縮める */
const MIN_WIDTH = 320;
const CELL = 32;
/** カメラは主人公を画面の左から 4 割の所に置く（進む先を広く見せる） */
const LEAD = 0.4;
/** 主人公の絵の番号（hero.png の列） */
const HERO = {
  idle: 0,
  run: 2,
  rise: 6,
  fall: 7,
  slash: 8,
  throw: 11,
  hurt: 12,
};
/** 刀の当たりがあるのは振り始めて 3〜10 フレーム（@kaidan/dochu-core の TUNING と同じ） */
const SLASH_LENGTH = 16;

/** 箱に合わせて 32px のコマを置く。feet は足元の中央に絵の下辺を、middle は中心どうしを合わせる */
export const transformSprite = (
  box: Box,
  options: { col: number; row: number; anchor: "feet" | "middle" },
): SpriteView => {
  const x = box.x + box.w / 2 - CELL / 2;
  const y =
    options.anchor === "feet"
      ? box.y + box.h - CELL
      : box.y + box.h / 2 - CELL / 2;
  return {
    sx: options.col * CELL,
    sy: options.row * CELL,
    sw: CELL,
    sh: CELL,
    x: Math.round(x),
    y: Math.round(y),
  };
};

/** 刀を振っているときの絵（振りかぶり・振り抜き・残心） */
export const transformSlashFrame = (player: Player): number => {
  const elapsed = SLASH_LENGTH - player.slash;
  if (elapsed < 3) return HERO.slash;
  return HERO.slash + (elapsed < 10 ? 1 : 2);
};

/** 主人公の今の絵（hero.png の列）。のけぞり → 斬る → 投げる → 空中 → 走る → 待機の順に見る */
export const transformHeroFrame = (
  player: Player,
  options: { frame: number },
): number => {
  if (player.invincible > 70) return HERO.hurt;
  if (player.slash > 0) return transformSlashFrame(player);
  if (player.throwPose > 0) return HERO.throw;
  if (!player.onGround) return player.vy < 0 ? HERO.rise : HERO.fall;
  if (Math.abs(player.vx) > 0.3)
    return HERO.run + (Math.floor(options.frame / 6) % 4);
  return HERO.idle + (Math.floor(options.frame / 30) % 2);
};

/** 化け狸の絵。倒れ → のけぞり → 歩き。倒れている間は点滅させる */
export const transformEnemies = (
  enemies: readonly Enemy[],
  options: { frame: number },
): SpriteView[] =>
  enemies
    .filter((e) => e.defeated === 0 || Math.floor(e.defeated / 3) % 2 === 0)
    .map((e) => {
      const walk = Math.floor(options.frame / 10) % 2;
      const col = e.defeated > 0 ? 3 : e.hurt > 0 ? 2 : walk;
      return transformSprite(e, {
        col,
        row: e.facing > 0 ? 0 : 1,
        anchor: "feet",
      });
    });

/** 小判（ときどき光る）と、回りながら飛ぶ手裏剣。どちらも items.png */
export const transformItems = (
  state: GameState,
): { kobans: SpriteView[]; shuriken: SpriteView[] } => {
  const shine = [0, 0, 0, 0, 1, 2][Math.floor(state.frame / 6) % 6] ?? 0;
  const spin = Math.floor(state.frame / 3) % 2;
  return {
    kobans: state.kobans
      .filter((k) => !k.taken)
      .map((k) =>
        transformSprite(k, { col: 2 + shine, row: 0, anchor: "middle" }),
      ),
    shuriken: state.projectiles.map((p) =>
      transformSprite(p, { col: spin, row: 0, anchor: "middle" }),
    ),
  };
};

/** 刀の軌跡。体の前に、振りの進みに合わせて伸びる弧 */
export const transformSlash = (player: Player): string => {
  const elapsed = SLASH_LENGTH - player.slash;
  if (player.slash === 0 || elapsed < 3 || elapsed > 10) return "";
  const [cx, cy] = [player.x + player.w / 2, player.y + player.h / 2];
  // 上（70°）から下へ、4 フレームかけて 130° 振り抜く。外の弧と内の弧で三日月にする
  const to = 70 - 130 * Math.min(1, (elapsed - 2) / 4);
  const at = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    const x = cx + player.facing * Math.cos(a) * r;
    return `${x.toFixed(1)} ${(cy - Math.sin(a) * r).toFixed(1)}`;
  };
  const flag = player.facing > 0 ? 1 : 0;
  return `M ${at(70, 20)} A 20 20 0 0 ${flag} ${at(to, 20)} L ${at(to, 14)} A 14 14 0 0 ${1 - flag} ${at(70, 14)} Z`;
};

/** カメラの左端（面の px）。主人公を画面の左から 4 割に置き、面の端は越えず、画面の 1 ピクセルにそろえる */
export const transformCamera = (
  state: GameState,
  options: { mapWidth: number; width: number; scale: number },
): number => {
  const lead = state.player.x + state.player.w / 2 - options.width * LEAD;
  const camera = Math.max(0, Math.min(lead, options.mapWidth - options.width));
  return Math.round(camera * options.scale) / options.scale;
};

/**
 * 今の状態を、画面の大きさ（px）に合わせた描く物にする。縦 14 マスが画面の高さに収まるよう拡大し（縦長の画面では横 20 マスが収まるまで縮め、上下の真ん中に置く）、
 * カメラは面の端を越えない
 */
export const transformScene = (
  state: GameState,
  stage: Stage,
  size: { width: number; height: number },
): SceneView => {
  const scale = Math.min(size.height / VIEW_HEIGHT, size.width / MIN_WIDTH);
  const width = size.width / scale;
  const { map } = stage;
  const camera = transformCamera(state, {
    mapWidth: map.width * map.tileSize,
    width,
    scale,
  });
  const { player, goal } = state;
  const blink = player.invincible > 0 && Math.floor(state.frame / 4) % 2 === 1;
  const col = transformHeroFrame(player, { frame: state.frame });
  const row = player.facing > 0 ? 0 : 1;
  const torii = { x: goal.x + goal.w / 2 - 24, y: goal.y + goal.h - 64 };
  return {
    scale,
    top: Math.round((size.height - VIEW_HEIGHT * scale) / 2),
    width,
    height: VIEW_HEIGHT,
    camera,
    torii: [{ sx: 0, sy: 0, sw: 48, sh: 64, ...torii }],
    enemies: transformEnemies(state.enemies, { frame: state.frame }),
    hero: blink ? [] : [transformSprite(player, { col, row, anchor: "feet" })],
    ...transformItems(state),
    slash: transformSlash(player),
  };
};
