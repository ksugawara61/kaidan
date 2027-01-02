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

/** 最後の 1 手はなく、登場シーンも流さない */
const IDLE = { last: undefined, intro: false } as const;

/** 盤面に state を描く */
const view = (state: GameState) => ({ state, area: AREA, ...IDLE });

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

/** ボスが telegraph の大技を予告している盤面 */
const warning = (
  state: GameState,
  telegraph: NonNullable<NonNullable<GameState["floor"]["boss"]>["telegraph"]>,
) =>
  view({
    ...state,
    floor: {
      ...state.floor,
      boss: {
        stunned: 0,
        cooldown: 0,
        enraged: false,
        resisted: {},
        telegraph,
      },
    },
  });

/** 岩角の洞の最下階。岩角の獣が起きて、突進の構えに入る */
export const HornedBeast: Story = {
  args: view(lairOf("shallow", 4)),
};

/**
 * 岩角の獣が下へ突進する構えのまま、プレイヤーが横へよけた。ボスは横を向かず、突進する下（正面）を向いたまま
 */
const beast = lairOf("shallow", 4);
const lair = beast.floor.enemies[0]?.pos ?? beast.hero.player.pos;
export const HornedBeastCharge: Story = {
  args: warning(
    {
      ...beast,
      hero: {
        ...beast.hero,
        player: {
          ...beast.hero.player,
          pos: { x: lair.x - 2, y: lair.y + 3 },
        },
      },
    },
    {
      move: "charge",
      wait: 1,
      dir: "down",
      cells: [2, 3, 4, 5].flatMap((dy) => [
        { x: lair.x, y: lair.y + dy },
        { x: lair.x + 1, y: lair.y + dy },
      ]),
    },
  ),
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
  args: warning(dragon, {
    move: "breath",
    wait: 2,
    dir: "down",
    cells: cone,
  }),
};

/** 水苔の岩屋の最下階。苔の大蛙が後ろ脚をたわめ、プレイヤーの周り 3 × 3 が赤くなる（2 手後に跳んでくる） */
const toad = lairOf("moss", 6);
const me = toad.hero.player.pos;
export const MossToad: Story = {
  args: warning(toad, {
    move: "pounce",
    wait: 2,
    dir: "down",
    target: me,
    cells: [-1, 0, 1].flatMap((dy) =>
      [-1, 0, 1].map((dx) => ({ x: me.x + dx, y: me.y + dy })),
    ),
  }),
};

/** 霜の坑道の最下階。霜の大狼が天井へ吠え、プレイヤーの周りに市松の赤い床が出る（次の手で氷柱が落ちる） */
const wolf = lairOf("frost", 12);
const at = wolf.hero.player.pos;
const RING = [-2, -1, 0, 1, 2];
export const FrostWolf: Story = {
  args: warning(wolf, {
    move: "icicles",
    wait: 1,
    dir: "down",
    cells: RING.flatMap((dy) =>
      RING.filter((dx) => (dx + dy) % 2 === 0).map((dx) => ({
        x: at.x + dx,
        y: at.y + dy,
      })),
    ),
  }),
};

/** 敵の種類と、プレイヤーから見た位置（dx, dy）の並び */
type Around = readonly (readonly [EnemyKind, number, number])[];

/** 地下 1 階の最初の部屋で、プレイヤーを around の敵が囲む */
const start = newGame(SEED, "swordsman");
const here = start.hero.player.pos;
const surrounded = (around: Around): GameState => ({
  ...start,
  floor: {
    ...start.floor,
    enemies: around.map(([kind, dx, dy], id) => ({
      id: 100 + id,
      kind,
      pos: { x: here.x + dx, y: here.y + dy },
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
  args: view(
    surrounded([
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
  ),
};

/** 人型でない 6 種の正面と後ろ姿。上の列は正面、下の列は後ろ姿、左右は横向き */
export const BeastFacings: Story = {
  args: view(
    surrounded([
      ["rat", 0, -4],
      ["bat", 0, -2],
      ["jelly", 0, 1],
      ["wraith", 0, 3],
      ["rustbug", -2, 0],
      ["sleeper", 2, 0],
      ["sleeper", -1, -3],
      ["rustbug", 1, 3],
    ]),
  ),
};

/** 地下 1 階の最初の部屋の床に、獣の骨と鉄くずが落ちている（踏むと拾う） */
export const FloorMaterials: Story = {
  args: view({
    ...surrounded([["rat", 3, -2]]),
    floor: {
      ...surrounded([["rat", 3, -2]]).floor,
      materialPiles: [
        { pos: { x: here.x + 1, y: here.y }, kind: "bone" },
        { pos: { x: here.x - 1, y: here.y + 1 }, kind: "scrap" },
      ],
    },
  }),
};

/** 行動（step の 2 つ目の引数） */
type Move = Parameters<typeof step>[1];

/**
 * state から action を 1 手進め、n 番目（0 から）の区切りまでを見せる盤面。画面が 1 手を順に見せるときのコマと同じで、
 * 盤面は区切りの時点、起きたことは 1 つ前の区切りからの分（2 コマ目からは行動を待つとして渡す）
 */
const beatOf = (state: GameState, action: Move, n: number) => {
  const { events } = step(state, action);
  const cuts = events.flatMap((e) => (e.type === "pause" ? [e] : []));
  const ends = events.flatMap((e, i) => (e.type === "pause" ? [i] : []));
  return {
    ...view(cuts[n]?.state ?? state),
    last: {
      action: n ? ({ type: "wait" } as const) : action,
      previous: cuts[n - 1]?.state ?? state,
      events: events.slice(n ? (ends[n - 1] ?? 0) + 1 : 0, ends[n]),
    },
    beat: n + 1,
  };
};

/** 右にネズミ、下にオーク（どちらも体力が多い）がいて、右を向いている */
const brawl: GameState = {
  ...surrounded([
    ["rat", 1, 0],
    ["orc", 0, 1],
  ]),
  hero: { ...start.hero, facing: "right" },
};
const punch = { type: "attack", dir: "right" } as const;

/** 1 手を順に見せる 1 コマ目。プレイヤーがネズミを殴り、ネズミの上に数字が出る（敵はまだ殴り返さない） */
export const PlayerTurn: Story = { args: beatOf(brawl, punch, 0) };

/** 2 コマ目。ネズミが殴り返し、プレイヤーの上に数字が出て画面が揺れる（オークは次のコマ） */
export const EnemyTurn: Story = { args: beatOf(brawl, punch, 1) };

/** 剣が傷み、砥石を持ち、4 マス左にネズミがいる。研いでいる 3 手目のコマで、頭の上に「研いでいる 3 / 5」が出て、ネズミが近づいてきている */
const whet = surrounded([["rat", -4, 0]]);
const blade = whet.bag.equipment.weapon;
export const Sharpening: Story = {
  args: beatOf(
    {
      ...whet,
      bag: {
        ...whet.bag,
        inventory: [{ id: 900, kind: "whetstone", count: 1, plus: 0 }],
        ...(blade && {
          equipment: { ...whet.bag.equipment, weapon: { ...blade, plus: -1 } },
        }),
      },
    },
    { type: "use", item: 900 },
    2,
  ),
};
