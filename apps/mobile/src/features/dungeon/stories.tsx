import {
  type Actor,
  type Bag,
  type EnemyKind,
  type Floor,
  type GameState,
  type Hero,
  newGame,
  type Pos,
  replay,
  step,
} from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Dungeon } from ".";
import { setSaveData } from "./datasources/save-data";

/**
 * ダンジョンの画面を、セーブを置いてから描く。
 * 画面は useService がセーブを読んで始めるので、決まった状態を保存しておけば毎回同じ画面になる
 * （Storybook の AsyncStorage はストーリーの iframe ごとのメモリー。.storybook/async-storage.ts）。
 */
const meta = {
  component: Dungeon,
  title: "dungeon",
} satisfies Meta<typeof Dungeon>;

export default meta;

type Story = StoryObj<typeof meta>;

const SEED = 20261225;

/** その状態のセーブを置いてから描くストーリー */
const withSave = (state: GameState): Story => ({
  loaders: [() => setSaveData(state)],
});

/** プレイヤーその人（hero）のうち、patch の項目だけを変える */
const withHero = (state: GameState, patch: Partial<Hero>): GameState => ({
  ...state,
  hero: { ...state.hero, ...patch },
});

/** プレイヤーの体（hero.player）のうち、patch の項目だけを変える */
const withPlayer = (state: GameState, patch: Partial<Actor>): GameState =>
  withHero(state, { player: { ...state.hero.player, ...patch } });

/** プレイヤーを pos に動かし、1 ターン待って視界を合わせる */
const standAt = (state: GameState, pos: Pos): GameState =>
  step(withPlayer(state, { pos }), { type: "wait" }).state;

/** プレイヤーを階段の上に動かす */
const onStairs = (state: GameState): GameState => {
  const i = state.floor.map.tiles.indexOf("stairs");
  const { width } = state.floor.map;
  return standAt(state, { x: i % width, y: Math.floor(i / width) });
};

const start = newGame(SEED);
/** 店の風呂敷の左上。プレイヤーが真ん中に立つ */
const here = start.hero.player.pos;
const around = { x: here.x - 1, y: here.y - 1 };

/** 始めたばかり。地下 1 階・Lv 1 */
export const Start: Story = withSave(start);

const UP = { type: "move", dir: "up" } as const;

/** 何手か歩き、奥の壁に突き当たって左を向いた。壁に食い込まず、足元の印が左を指す */
export const Explored: Story = withSave(
  replay(SEED, [
    { type: "move", dir: "right" },
    { type: "move", dir: "right" },
    ...Array.from({ length: 8 }, () => UP),
    { type: "face", dir: "left" },
  ]),
);

/** プレイヤーから、d に 2 つずつ並べたずれ（横・縦）だけ離れたマスのうち、壁でないもの */
const floorsNear = ({ hero, floor }: GameState, d: readonly number[]): Pos[] =>
  d
    .flatMap((dx, i) => (i % 2 ? [] : [{ dx, dy: d[i + 1] ?? 0 }]))
    .map(({ dx, dy }) => ({
      x: hero.player.pos.x + dx,
      y: hero.player.pos.y + dy,
    }))
    .filter((p) => floor.map.tiles[p.y * floor.map.width + p.x] !== "wall");

const LOOT = ["bread", "potion-heal", "sword", "wood-shield", "arrow"] as const;

/** 道具が落ちている。パンを足元に、薬・剣・盾・矢をプレイヤーの近くの床に置く */
const withItems = (state: GameState): GameState => {
  const floors = floorsNear(state, [0, 0, -1, 1, 0, -1, 1, 1, -1, -1]);
  return withFloor(state, {
    items: floors.map((pos, i) => ({
      pos,
      item: { id: 900 + i, kind: LOOT[i] ?? "bread", count: 1, plus: 0 },
    })),
  });
};

/** 周りに置く敵の強さ */
const STATS = { hp: 10, maxHp: 10, atk: 3, def: 1, energy: 0 };

/** 特技を持つ敵（ゼリー・こそ泥・サビムシ・影の術師・眠り蜘蛛・吸い取り霊）か、kinds の敵が周りにいる */
const withMonsters = (
  state: GameState,
  kinds: readonly EnemyKind[] = [
    "jelly",
    "thief",
    "rustbug",
    "mage",
    "sleeper",
    "wraith",
  ],
): GameState => {
  const cells = floorsNear(state, [2, 0, -2, 1, 0, -2, 2, 2, -2, -2, 1, -2]);
  return withFloor(state, {
    enemies: cells.slice(0, kinds.length).map((pos, i) => ({
      id: 800 + i,
      kind: kinds[i] ?? "jelly",
      pos,
      ...STATS,
    })),
  });
};

/** 階（floor）のうち、patch の項目だけを変える */
const withFloor = (state: GameState, patch: Partial<Floor>): GameState => ({
  ...state,
  floor: { ...state.floor, ...patch },
});

/** 持ち歩く物のうち、bag の項目だけを変える */
const withBag = (state: GameState, bag: Partial<Bag>): GameState => ({
  ...state,
  bag: { ...state.bag, ...bag },
});

/** 見つかった罠が周りにある */
export const Traps: Story = withSave({
  ...withFloor(start, {
    // 右隣に落とし穴、左下にワープ
    traps: (["pit", "warp"] as const).map((kind, i) => ({
      pos: { x: here.x + (i ? -1 : 1), y: here.y + i },
      kind,
      found: true,
    })),
  }),
  log: ["罠を見つけた。"],
});

/** 店の場面の持ち物（未払いのパン）と風呂敷 */
const UNPAID = {
  gold: 120,
  inventory: [{ id: 870, kind: "bread", count: 1, plus: 0, unpaid: 35 }],
} as const;
const mat = { ...around, w: 3, h: 3 };

/**
 * 店。3 × 3 の風呂敷の真ん中に立ち、風呂敷に売り物が並び、右隣に店主が立つ。未払いのパンを持っている。
 * 足元の売り物は拾わずに乗っていて「拾う」が出る。左へ 2 歩で風呂敷を出ようとすると店主が確かめる
 */
export const Shop: Story = withSave({
  ...withFloor(withMonsters(withBag(start, UNPAID), ["shopkeeper"]), {
    shop: { room: 0, keeper: 800, angry: false, mat },
    items: [-1, 0, 1].map((dx, i) => ({
      pos: { x: here.x + dx, y: here.y + (dx && 1) },
      item: { id: 860 + i, kind: "potion-heal" as const, count: 1, plus: 0 },
      price: 50,
    })),
  }),
  log: ["パン（35 ゴールド）を拾った。"],
});

/** 特技を持つ敵 */
export const Monsters: Story = withSave(withMonsters(start));

/** 深い階だけに出る敵（蛮族・狂戦士・古の魔導師・黒騎士） */
export const DeepMonsters: Story = withSave({
  ...withMonsters(start, ["brute", "berserker", "sorcerer", "knight"]),
  depth: 20,
});

/** 足元と周りに道具が落ちている（足元のパンで「拾う」が出る） */
export const Items: Story = withSave(withItems(start));

/** 残りわずかの剣・下がりきった鉄の盾を装備し、パン・分からない薬（見た目の名前）・矢・砥石を持つ */
const withGear = (state: GameState): GameState =>
  withBag(state, {
    inventory: [
      { id: 911, kind: "bread", count: 1, plus: 0 },
      { id: 912, kind: "potion-heal", count: 1, plus: 0 },
      { id: 913, kind: "arrow", count: 8, plus: 0 },
      { id: 916, kind: "whetstone", count: 1, plus: 0 },
    ],
    equipment: {
      weapon: { id: 910, kind: "sword", count: 1, plus: 0, wear: 12 },
      shield: { id: 914, kind: "iron-shield", count: 1, plus: -1 },
    },
  });

/** 持ち物の画面を開き、パンを選んだところ。足元にもパンがあり、先頭に足元の行が出て「置く」の代わりに「交換」が出る */
export const Inventory: Story = {
  ...withSave(withGear(withItems(start))),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByLabelText("持ち物"));
    await userEvent.click(await canvas.findByText("パン"));
  },
};

/** 分からない薬に「回復？」と名前を付けてあり、もう一度付け直そうと入力欄を開いたところ */
export const Label: Story = {
  ...withSave({
    ...withGear(start),
    knowledge: { ...start.knowledge, notes: { "potion-heal": "回復？" } },
  }),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByLabelText("持ち物"));
    await userEvent.click(await canvas.findByText(/（回復？）/));
    await userEvent.click(await canvas.findByText("名前"));
  },
};

/** 混乱と倍速にかかっている。状態異常とログが盤面の上に重なる */
export const Conditions: Story = withSave({
  ...withPlayer(start, { conditions: { confused: 4, fast: 9 } }),
  log: ["混乱した。", "動きが速くなった。"],
});

/**
 * 魔法使いで「向き」を押し、パッドで向きだけ変えるモードにしたところ。パッドの色が変わる。
 * 技のある職業なので、持ち物のボタンの上に「技」が出る
 */
export const Turning: Story = {
  ...withSave(withMonsters(newGame(SEED, "mage"), ["rat", "goblin"])),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByLabelText(/だけにする/));
  },
};

/**
 * 魔法使いが階段の上にいる。攻撃のボタンの上に「降りる」、持ち物の上に「技」が出る（攻撃のボタンの位置は変わらない）。
 * 右下のボタンが全部出るので、VRT は狭い幅（vrt/storybook.spec.ts の NARROW）でも撮る
 */
export const OnStairs: Story = withSave(onStairs(newGame(SEED, "mage")));

const deeper = withGear(step(onStairs(start), { type: "descend" }).state);
/** 地下 2 階へ。レベルが上がり、剣は残りわずか（赤）・盾は下がりきった（空で防の数も赤）。攻・防の横の印で砥石の使い時がわかる */
export const Deeper: Story = withSave(withHero(deeper, { level: 4, xp: 17 }));

/** 岩角の洞の地下 4 階から最下階へ降り、眠るボスの 2 マス下まで来て起こした。ボスは 2 × 2 の大きさで、HUD にボスの体力のバーが出る */
const arrived = step(
  { ...onStairs(newGame(SEED, "swordsman", "shallow")), depth: 4 },
  { type: "descend" },
).state;
const den = arrived.floor.enemies[0]?.pos ?? arrived.hero.player.pos;
const below = { x: den.x, y: den.y + 3 };
const lair = standAt(withHero(arrived, { facing: "up" }), below);

export const Lair: Story = withSave(lair);
/**
 * 角を折ったあと、ボスがまた突進の構えに入った。来る床（2 マス幅で 4 列）が赤くなり、
 * HUD は怒りの印と「角折れ」に変わる
 */
const cells = [2, 3, 4, 5].flatMap((y) =>
  [0, 1].map((x) => ({ x: den.x + x, y: den.y + y })),
);
const raging = { stunned: 0, cooldown: 0, resisted: {}, enraged: true };
const telegraph = { move: "charge", wait: 1, dir: "down", cells } as const;
export const Charge: Story = withSave(
  withFloor(lair, { boss: { ...raging, telegraph, broken: true } }),
);
/** ボスを倒したあと。「踏破！」が出て、8 方向パッドは押せない */
export const Cleared: Story = withSave({
  ...withFloor(lair, { enemies: [] }),
  status: "cleared",
  log: [...lair.log, "岩角の獣を討ち取った！"],
});

/** 力尽きたあと。「はじめから」が出て、8 方向パッドは押せない */
export const Dead: Story = withSave({
  ...withPlayer(start, { hp: 0 }),
  status: "dead",
});
