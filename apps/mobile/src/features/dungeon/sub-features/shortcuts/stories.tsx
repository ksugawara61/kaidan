import { type GameState, newGame, summarizeGame } from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Shortcuts } from ".";
import { setShortcutsData } from "./datasources/shortcuts";

/** 攻撃のボタンの上の 3 枠。盤面は描かず、枠の中身を保存してから並びだけを描く */
const meta = {
  component: Shortcuts,
  tags: ["no-board"],
  title: "dungeon/shortcuts",
} satisfies Meta<typeof Shortcuts>;

export default meta;

type Story = StoryObj<typeof meta>;

const SEED = 20261225;

/** 木の矢 12 本を持たせる */
const withArrows = (state: GameState, count: number): GameState => ({
  ...state,
  bag: {
    ...state.bag,
    inventory: [
      ...state.bag.inventory,
      { id: 900, kind: "arrow", count, plus: 0 },
    ],
  },
});

/** まだ何も登録していない剣士。3 枠とも空 */
export const Empty: Story = {
  args: {
    summary: summarizeGame(newGame(SEED, "swordsman")),
    onAction: () => undefined,
  },
  loaders: [() => setShortcutsData({})],
};

/** Lv 8・満腹度 10 の魔法使い。矢 12 本・火の玉（満腹度 4）・雷（満腹度 12 で足りず暗い） */
export const Mage: Story = {
  args: {
    summary: summarizeGame(
      withArrows(
        {
          ...newGame(SEED, "mage"),
          hero: { ...newGame(SEED, "mage").hero, level: 8, fullness: 10 },
        },
        12,
      ),
    ),
    onAction: () => undefined,
  },
  loaders: [
    () =>
      setShortcutsData({
        mage: [
          { type: "arrow", kind: "arrow" },
          { type: "skill", skill: "fireball" },
          { type: "skill", skill: "thunder" },
        ],
      }),
  ],
};

/** 次の冒険の Lv 1 の魔法使い。矢は持っておらず 0 本、雷はまだ覚えていないので絵だけ暗く残る */
export const NextRun: Story = {
  args: {
    summary: summarizeGame(newGame(SEED, "mage")),
    onAction: () => undefined,
  },
  loaders: [
    () =>
      setShortcutsData({
        mage: [
          { type: "arrow", kind: "arrow" },
          { type: "skill", skill: "fireball" },
          { type: "skill", skill: "thunder" },
        ],
      }),
  ],
};

/** Lv 7 の戦士。技は体力で払うので数字が赤い。真ん中の枠は空 */
export const Warrior: Story = {
  args: {
    summary: summarizeGame(
      withArrows(
        {
          ...newGame(SEED, "warrior"),
          hero: { ...newGame(SEED, "warrior").hero, level: 7 },
        },
        5,
      ),
    ),
    onAction: () => undefined,
  },
  loaders: [
    () =>
      setShortcutsData({
        warrior: [
          { type: "skill", skill: "smash" },
          undefined,
          { type: "skill", skill: "roar" },
        ],
      }),
  ],
};
