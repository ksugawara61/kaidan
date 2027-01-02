import type { Bestiary as Data } from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Bestiary } from ".";
import { setBestiaryData } from "./datasources/bestiary";

/** 討伐図鑑。図鑑を保存しておいてから描く（Storybook の AsyncStorage は iframe ごとのメモリー） */
const meta = {
  component: Bestiary,
  args: { onBack: () => undefined },
  // 図鑑は盤面（three.js）を描かないので、VRT は盤面の画像を待たない
  tags: ["no-board"],
  title: "bestiary",
} satisfies Meta<typeof Bestiary>;

export default meta;

type Story = StoryObj<typeof meta>;

/** まだどのボスも倒していない（4 体とも影） */
export const Empty: Story = {
  loaders: [() => setBestiaryData({ version: 1, bosses: {}, counted: [] })],
};

const HUNTED: Data = {
  version: 1,
  bosses: {
    "horned-beast": {
      kills: 5,
      largest: { height: 271, weight: 1223, key: "11:1" },
      smallest: { height: 227, weight: 716, key: "8:1" },
    },
    "frost-wolf": {
      kills: 2,
      largest: { height: 317, weight: 784, key: "6:1" },
      smallest: { height: 284, weight: 566, key: "3:1" },
    },
  },
  counted: [],
};

/** 岩角の獣と霜の大狼を倒した。苔の大蛙と灰の竜は影 */
export const Hunted: Story = {
  loaders: [() => setBestiaryData(HUNTED)],
};
