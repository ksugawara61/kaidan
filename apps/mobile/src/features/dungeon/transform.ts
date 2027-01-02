import type { Dir, GameSummary } from "@kaidan/core";
import type { PanGestureHandlerEventPayload } from "react-native-gesture-handler";
import {
  type GearView,
  transformGear,
} from "./sub-features/inventory/transform";

/** これより短いスワイプは移動にしない（指のぶれをタップ扱いにする） */
const SWIPE_THRESHOLD = 24;

/** 盤面に重ねて出すログの行数。これより古い行は出さない */
const LOG_LINES = 3;

/**
 * HUD に出す数値。bossHp・bossMaxHp は最下階のボスの体力（ボスがいなければどちらも 0）、
 * bossEnraged はボスが怒っている（体力が半分を切った）、bossBroken は壊した部位の印（「角折れ」。なければ空文字）。
 * atk・def の Wear・Tone・Spent は攻・防の横に出す武器・盾の傷みの印（残り 0〜1・色・下がりきったか。装備の欄と同じ値）
 */
export type HudView = Record<
  "bossHp" | "bossMaxHp" | "atkWear" | "defWear",
  number
> &
  Record<"atkTone" | "defTone", GearView["tone"]> &
  Record<"atkSpent" | "defSpent" | "bossEnraged", boolean> & {
    bossBroken: string;
  } & Pick<
    GameSummary,
    | "depth"
    | "goalDepth"
    | "hp"
    | "maxHp"
    | "level"
    | "xp"
    | "nextXp"
    | "atk"
    | "def"
    | "fullness"
    | "maxFullness"
    | "gold"
  >;

/** 盤面に重ねて出す、かかっている状態異常と直近のログ（古い順） */
export type LogView = Pick<GameSummary, "conditions" | "log">;

/** HUD・盤面に重ねるログ・ボタンの出し分け・パッドの向き（持ち物の画面は inventory/transform.ts、技の画面は skills/transform.ts） */
export type DungeonView = {
  hud: HudView;
  log: LogView;
  /** 足元。階段なら「降りる」、道具なら「拾う」を出す */
  spot: "stairs" | "item" | "none";
  /** 冒険が終わった（パッド・ボタンを押せなくする） */
  over: boolean;
  /** パッドに渡す、押せなくするか（冒険が終わった）と、今の向き */
  pad: { disabled: boolean; facing: Dir };
  /** 職業の技がある（「技」のボタンを出す） */
  hasSkills: boolean;
};

/** ボスのいない階の HUD のボスの欄（バーを出さない） */
const NO_BOSS = { hp: 0, maxHp: 0, enraged: false, broken: "" } as const;

/** 枠に装備がないときの傷みの印（満タン） */
const NO_WEAR = { ratio: 1, tone: "good", spent: false } as const;

/** core がまとめた値（summarizeGame）を、HUD・ログ・ボタンに出す形に分ける。ログは直近の数行だけ */
export const transformDungeon = (summary: GameSummary): DungeonView => {
  const {
    inventory: _items,
    inventoryLimit: _limit,
    equipment,
    ...rest
  } = summary;
  const wearOf = (slot: "weapon" | "shield") => {
    const gear = equipment.find((g) => g.slot === slot);
    return gear ? transformGear(gear) : NO_WEAR;
  };
  const weapon = wearOf("weapon");
  const shield = wearOf("shield");
  const {
    job: _job,
    jobName: _name,
    skills,
    arrows: _arrows,
    staffs: _staffs,
    seed: _seed,
    ...shown
  } = rest;
  const { status, onStairs, underfoot, facing, conditions, log, ...rows } =
    shown;
  const { boss, dungeonName: _dungeon, ...hud } = rows;
  return {
    hud: {
      ...hud,
      bossHp: (boss ?? NO_BOSS).hp,
      bossMaxHp: (boss ?? NO_BOSS).maxHp,
      bossEnraged: (boss ?? NO_BOSS).enraged,
      bossBroken: (boss ?? NO_BOSS).broken,
      atkWear: weapon.ratio,
      atkTone: weapon.tone,
      atkSpent: weapon.spent,
      defWear: shield.ratio,
      defTone: shield.tone,
      defSpent: shield.spent,
    },
    log: { conditions, log: log.slice(-LOG_LINES) },
    spot: onStairs ? "stairs" : underfoot !== undefined ? "item" : "none",
    over: status !== "playing",
    pad: { disabled: status !== "playing", facing },
    hasSkills: skills.length > 0,
  };
};

/** 右から時計回りに 45° ずつの向き（画面の y は下が正） */
const SWIPE_DIRS: readonly Dir[] = [
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
];

/** スワイプの移動量を 8 方向に丸める（45° ずつの扇形）。短すぎるときは undefined */
export const transformSwipe = (
  event: Pick<PanGestureHandlerEventPayload, "translationX" | "translationY">,
): Dir | undefined => {
  const { translationX: dx, translationY: dy } = event;
  if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return undefined;
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return SWIPE_DIRS[(sector + 8) % 8];
};
