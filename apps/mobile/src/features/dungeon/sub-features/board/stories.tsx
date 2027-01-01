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
  const i = start.floor.map.tiles.indexOf("stairs");
  const stairs = {
    x: i % start.floor.map.width,
    y: Math.floor(i / start.floor.map.width),
  };
  const down = step(
    {
      ...start,
      depth,
      hero: { ...start.hero, player: { ...start.hero.player, pos: stairs } },
    },
    { type: "descend" },
  ).state;
  const den = down.floor.enemies[0]?.pos ?? down.hero.player.pos;
  const pos: Pos = { x: den.x, y: den.y + 3 };
  return step(
    {
      ...down,
      hero: {
        ...down.hero,
        facing: "up",
        player: { ...down.hero.player, pos },
      },
    },
    { type: "wait" },
  ).state;
};

/** 岩角の洞の最下階。岩角の獣が起きて、突進の構えに入る */
export const HornedBeast: Story = {
  args: { state: lairOf("shallow", 4), last: undefined, area: AREA },
};

/**
 * 岩角の獣が下へ突進する構えのまま、プレイヤーが横へよけた。ボスは横を向かず、突進する下（正面）を向いたまま
 */
const beast = lairOf("shallow", 4);
const lair = beast.floor.enemies[0]?.pos ?? beast.hero.player.pos;
export const HornedBeastCharge: Story = {
  args: {
    state: {
      ...beast,
      hero: {
        ...beast.hero,
        player: { ...beast.hero.player, pos: { x: lair.x - 2, y: lair.y + 3 } },
      },
      floor: {
        ...beast.floor,
        boss: {
          stunned: 0,
          cooldown: 0,
          enraged: false,
          resisted: {},
          telegraph: {
            move: "charge",
            wait: 1,
            dir: "down",
            cells: [2, 3, 4, 5].flatMap((dy) => [
              { x: lair.x, y: lair.y + dy },
              { x: lair.x + 1, y: lair.y + dy },
            ]),
          },
        },
      },
    },
    last: undefined,
    area: AREA,
  },
};

/** 灰の深淵の最下階。灰の竜が起きて、火の息を吸い込む。前に扇形の赤い床が出る */
const dragon = lairOf("deep", 24);
const den = dragon.floor.enemies[0]?.pos ?? dragon.hero.player.pos;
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
      floor: {
        ...dragon.floor,
        boss: {
          stunned: 0,
          cooldown: 0,
          enraged: false,
          resisted: {},
          telegraph: { move: "breath", wait: 2, dir: "down", cells: cone },
        },
      },
    },
    last: undefined,
    area: AREA,
  },
};

/** 敵の種類と、プレイヤーから見た位置（dx, dy）の並び */
type Around = readonly (readonly [EnemyKind, number, number])[];

/** 地下 1 階の最初の部屋で、プレイヤーを around の敵が囲む */
const start = newGame(SEED, "swordsman");
const surrounded = (around: Around): GameState => ({
  ...start,
  floor: {
    ...start.floor,
    enemies: around.map(([kind, dx, dy], id) => ({
      id: 100 + id,
      kind,
      pos: { x: start.hero.player.pos.x + dx, y: start.hero.player.pos.y + dy },
      hp: 10,
      maxHp: 10,
      atk: 1,
      def: 0,
      energy: 0,
    })),
  },
});

/**
 * プレイヤーを人型の敵が囲む。同じ列の上の敵（黒騎士）は正面、下の敵（蛮族）は後ろ姿、
 * 横と斜めの敵は横向きでプレイヤーのほうを向く
 */
export const EnemyFacings: Story = {
  args: {
    state: surrounded([
      ["knight", 0, -2],
      ["brute", 0, 2],
      ["thief", -2, 0],
      ["mage", 2, 0],
      ["goblin", -2, -2],
      ["orc", 2, -2],
      ["berserker", -2, 2],
      ["sorcerer", 2, 2],
      ["shopkeeper", 1, -3],
    ]),
    last: undefined,
    area: AREA,
  },
};

/** 人型でない 6 種の正面と後ろ姿。上の列は正面、下の列は後ろ姿、左右は横向き */
export const BeastFacings: Story = {
  args: {
    state: surrounded([
      ["rat", 0, -4],
      ["bat", 0, -2],
      ["jelly", 0, 1],
      ["wraith", 0, 3],
      ["rustbug", -2, 0],
      ["sleeper", 2, 0],
      ["sleeper", -1, -3],
      ["rustbug", 1, 3],
    ]),
    last: undefined,
    area: AREA,
  },
};

/** 地下 1 階の最初の部屋の床に、獣の骨と鉄くずが落ちている（踏むと拾う） */
export const FloorMaterials: Story = {
  args: {
    state: {
      ...surrounded([["rat", 3, -2]]),
      floor: {
        ...surrounded([["rat", 3, -2]]).floor,
        materialPiles: [
          {
            pos: { x: start.hero.player.pos.x + 1, y: start.hero.player.pos.y },
            kind: "bone",
          },
          {
            pos: {
              x: start.hero.player.pos.x - 1,
              y: start.hero.player.pos.y + 1,
            },
            kind: "scrap",
          },
        ],
      },
    },
    last: undefined,
    area: AREA,
  },
};
