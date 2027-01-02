import {
  type GameState,
  type ItemKind,
  newGame,
  type Shortcut,
  summarizeGame,
} from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Shortcuts } from ".";
import { setShortcutsData } from "./datasources/shortcuts";

/** 攻撃のボタンの上の 3 枠。盤面は描かず、枠の中身を保存してから並びだけを描く */
const meta = {
  component: Shortcuts,
  // 枠の縁と右下の数字は枠の外へ少しはみ出すので、画面の端で切れないよう余白を取る
  parameters: { layout: "padded" },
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

/** 杖 1 本 */
const staff = (id: number, kind: ItemKind, count: number) => ({
  id,
  kind,
  count,
  plus: 0,
});

/**
 * 杖を持つ魔法使い。眠りの杖（振って分かった・残り 3 回）、分からない雷の杖、使い切った鈍足の杖。
 * 鈍足の杖の前に拾った雷の杖は種類が分からないので、見た目の名前と「?」で出る
 */
const staffs: GameState = (() => {
  const state = newGame(SEED, "mage");
  return {
    ...state,
    knowledge: {
      ...state.knowledge,
      identified: ["staff-sleep", "staff-slow"],
    },
    bag: {
      ...state.bag,
      inventory: [
        ...state.bag.inventory,
        staff(901, "staff-bolt", 5),
        staff(902, "staff-sleep", 3),
        staff(903, "staff-slow", 0),
      ],
    },
  };
})();

/** その冒険の杖の枠（見た目の名前と絵・シード） */
const staffSlot = (kind: ItemKind): Shortcut => {
  const look = staffs.knowledge.appearances[kind];
  return {
    type: "staff",
    appearance: look?.name ?? "",
    look: look?.look === "crooked-staff" ? "crooked-staff" : "violet-staff",
    run: staffs.seed,
  };
};

/** 分からない杖（?）・分かった杖（残り 3 回）・使い切った杖（0 回で暗い） */
export const Staffs: Story = {
  args: { summary: summarizeGame(staffs), onAction: () => undefined },
  loaders: [
    () =>
      setShortcutsData({
        mage: [
          staffSlot("staff-bolt"),
          staffSlot("staff-sleep"),
          staffSlot("staff-slow"),
        ],
      }),
  ],
};

/** Mage の枠で「編集」を押した。枠の縁が金色になり、押すと使わずに登録の一覧を開く */
export const Editing: Story = {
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
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("編集"));
    await canvas.findByText("やめる");
  },
};
