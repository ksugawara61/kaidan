import {
  type Equipment,
  type GameState,
  type Item,
  newGame,
  summarizeGame,
} from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Inventory } from ".";

/**
 * 持ち物の画面。盤面は描かず、上の装備の欄（武器・盾の強さと傷みのバー）と、下の道具の一覧だけを描く。
 * 傷む速さは職業で決まり、ここではどれも剣士（15 回使うと 1 下がる）
 */
const meta = {
  component: Inventory,
  tags: ["no-board"],
  title: "dungeon/inventory",
} satisfies Meta<typeof Inventory>;

export default meta;

type Story = StoryObj<typeof meta>;

const SEED = 20261225;
const start = newGame(SEED);

/** 持ち物はパン・矢・砥石 */
const TOOLS: readonly Item[] = [
  { id: 911, kind: "bread", count: 1, plus: 0 },
  { id: 913, kind: "arrow", count: 8, plus: 0 },
  { id: 916, kind: "whetstone", count: 1, plus: 0 },
];

/** equipment を装備し、inventory を持っている剣士 */
const carrying = (
  equipment: Equipment,
  inventory: readonly Item[] = TOOLS,
): GameState => ({ ...start, bag: { ...start.bag, inventory, equipment } });

/** 画面の既定の props。何も選んでいない */
const panel = (state: GameState) => ({
  summary: summarizeGame(state),
  selected: undefined,
  labeling: false,
  onSelect: () => undefined,
  onClose: () => undefined,
  onAction: () => undefined,
});

/** 工房から持ち込んだ岩角の剣と、傷まない木の盾（下がる幅が 0）。どちらもバーが満タン */
export const Fresh: Story = {
  args: panel(
    carrying({
      weapon: { id: 1, kind: "horn-sword", count: 1, plus: 0 },
      shield: { id: 2, kind: "wood-shield", count: 1, plus: 0 },
    }),
  ),
};

/**
 * 岩角の剣が 1 下がって（攻 3 / 4）さらに 5 回使い、鉄の盾はまだ下がらずに 10 回使った。
 * バーは下がる段の途中でも使った回数の分だけ減り、どちらも残りが半分を切って黄色になる
 */
export const Midway: Story = {
  args: panel(
    carrying({
      weapon: { id: 1, kind: "horn-sword", count: 1, plus: -1, wear: 5 },
      shield: { id: 2, kind: "iron-shield", count: 1, plus: 0, wear: 10 },
    }),
  ),
};

/** 剣も鉄の盾も元の半分まで下がりきった。バーは空で、強さと「下がりきった」が赤く出る */
export const Worn: Story = {
  args: panel(
    carrying({
      weapon: { id: 1, kind: "sword", count: 1, plus: -1 },
      shield: { id: 2, kind: "iron-shield", count: 1, plus: -1 },
    }),
  ),
};

/** 道具を 20 個持っていっぱい。装備は数えないので「持ち物 20 / 20」のまま、装備の欄は上に残る */
export const Full: Story = {
  args: panel(
    carrying(
      start.bag.equipment,
      Array.from({ length: 20 }, (_, i) => ({
        id: 900 + i,
        kind: i % 2 === 0 ? "bread" : "potion-heal",
        count: 1,
        plus: 0,
      })),
    ),
  ),
};
