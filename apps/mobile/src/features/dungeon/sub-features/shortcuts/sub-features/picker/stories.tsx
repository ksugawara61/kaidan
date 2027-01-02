import { type GameState, newGame, summarizeGame } from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Picker } from ".";

/** ショートカットの登録の一覧。盤面は描かず、一覧だけを開く */
const meta = {
  component: Picker,
  tags: ["no-board"],
  title: "dungeon/shortcuts/picker",
} satisfies Meta<typeof Picker>;

export default meta;

type Story = StoryObj<typeof meta>;

const SEED = 20261225;

const handlers = {
  index: 0,
  current: undefined,
  currentLabel: "",
  onChoose: () => undefined,
  onClear: () => undefined,
  onClose: () => undefined,
};

/** 木の矢 8 本と、分からない杖・眠りの杖 2 本を持つ Lv 3 の魔法使い */
const mage: GameState = (() => {
  const state = newGame(SEED, "mage");
  return {
    ...state,
    hero: { ...state.hero, level: 3 },
    knowledge: { ...state.knowledge, identified: ["staff-sleep"] },
    bag: {
      ...state.bag,
      inventory: [
        ...state.bag.inventory,
        { id: 900, kind: "arrow", count: 8, plus: 0 },
        { id: 901, kind: "staff-bolt", count: 5, plus: 0 },
        { id: 902, kind: "staff-sleep", count: 2, plus: 0 },
        { id: 903, kind: "staff-sleep", count: 3, plus: 0 },
      ],
    },
  };
})();

/** 矢・杖・技が並ぶ */
export const WithStaffs: Story = {
  args: { ...handlers, summary: summarizeGame(mage) },
};

/** 技のない剣士が矢も杖も持っていない。見つけると登録できると案内する */
export const Nothing: Story = {
  args: { ...handlers, summary: summarizeGame(newGame(SEED, "swordsman")) },
};

/**
 * 木の矢を登録した枠を開いた。一覧の上に「枠から外す」が出て、今入っている物を添える。
 * タイトルの下に、編集から入れ替え・外すができる案内が出る
 */
export const Filled: Story = {
  args: {
    ...handlers,
    summary: summarizeGame(mage),
    current: { type: "arrow", kind: "arrow" },
    currentLabel: "木の矢を撃つ（残り 8 本）",
  },
};
