import {
  type EnemyKind,
  type GameState,
  newGame,
  type Pos,
  step,
} from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Board } from ".";

/** 盤面だけを、決まった状態から描く。ボスの絵（2×2 のマスに 64px の絵）や、敵の向きを大きく見る */
const meta = {
  component: Board,
  title: "dungeon/board",
} satisfies Meta<typeof Board>;

export default meta;

type Story = StoryObj<typeof meta>;

const SEED = 20261225;
const AREA = { width: 390, height: 560 };

/** そのダンジョンの最下階へ降り、眠るボスの 3 マス下に立って起こした状態 */
const lairOf = (dungeon: GameState["dungeon"], depth: number): GameState => {
  const start = newGame(SEED, "swordsman", dungeon);
  const i = start.map.tiles.indexOf("stairs");
  const stairs = { x: i % start.map.width, y: Math.floor(i / start.map.width) };
  const down = step(
    { ...start, depth, player: { ...start.player, pos: stairs } },
    { type: "descend" },
  ).state;
  const den = down.enemies[0]?.pos ?? down.player.pos;
  const pos: Pos = { x: den.x, y: den.y + 3 };
  return step(
    { ...down, facing: "up", player: { ...down.player, pos } },
    { type: "wait" },
  ).state;
};

/** 岩角の洞の最下階。岩角の獣が起きて、突進の構えに入る */
export const HornedBeast: Story = {
  args: { state: lairOf("shallow", 4), last: undefined, area: AREA },
};

/** 灰の深淵の最下階。灰の竜が起きて、火の息を吸い込む。前に扇形の赤い床が出る */
const dragon = lairOf("deep", 24);
const den = dragon.enemies[0]?.pos ?? dragon.player.pos;
const cone = [2, 3, 4].flatMap((dy) =>
  Array.from({ length: 2 + (dy - 2) * 2 }, (_, n) => ({
    x: den.x - (dy - 2) + n,
    y: den.y + dy,
  })),
);
export const AshDragon: Story = {
  args: {
    state: {
      ...dragon,
      boss: {
        stunned: 0,
        cooldown: 0,
        enraged: false,
        resisted: {},
        telegraph: { move: "breath", wait: 2, dir: "down", cells: cone },
      },
    },
    last: undefined,
    area: AREA,
  },
};

/**
 * プレイヤーを人型の敵が囲む。同じ列の上の敵（黒騎士）は正面、下の敵（蛮族）は後ろ姿、
 * 横と斜めの敵は横向きでプレイヤーのほうを向く
 */
const start = newGame(SEED, "swordsman");
const around: readonly [EnemyKind, number, number][] = [
  ["knight", 0, -2],
  ["brute", 0, 2],
  ["thief", -2, 0],
  ["mage", 2, 0],
  ["goblin", -2, -2],
  ["orc", 2, -2],
  ["berserker", -2, 2],
  ["sorcerer", 2, 2],
  ["shopkeeper", 1, -3],
];
export const EnemyFacings: Story = {
  args: {
    state: {
      ...start,
      enemies: around.map(([kind, dx, dy], id) => ({
        id: 100 + id,
        kind,
        pos: { x: start.player.pos.x + dx, y: start.player.pos.y + dy },
        hp: 10,
        maxHp: 10,
        atk: 1,
        def: 0,
        energy: 0,
      })),
    },
    last: undefined,
    area: AREA,
  },
};
