import type { Meta, StoryObj } from "@storybook/react";
import { Workshop } from ".";
import { setStashData } from "./datasources/stash";

/** 工房の画面。倉庫を置いてから描く（Storybook の AsyncStorage は iframe ごとのメモリー） */
const meta = {
  component: Workshop,
  args: { onBack: () => undefined },
  // 工房は盤面（three.js）を描かないので、VRT は盤面の画像を待たない
  tags: ["no-board"],
  title: "workshop",
} satisfies Meta<typeof Workshop>;

export default meta;

type Story = StoryObj<typeof meta>;

/** まだ何も持ち帰っていない */
export const Empty: Story = {
  loaders: [
    () =>
      setStashData({
        version: 1,
        materials: {},
        gear: [],
        loadout: {},
        banked: [],
      }),
  ],
};

/** 岩角の洞で 2 回狩った。岩角の盾を作って持ち込み中で、岩角の剣も作れる */
export const Hunted: Story = {
  loaders: [
    () =>
      setStashData({
        version: 1,
        materials: { "rock-horn": 4, "beast-hide": 2, bone: 3, scrap: 1 },
        gear: ["horn-shield"],
        loadout: { shield: "horn-shield" },
        banked: [],
      }),
  ],
};

/** 「作る」を押して岩角の剣を作った。素材が減り、空いていた武器の枠で持ち込む */
export const Crafted: Story = {
  ...Hunted,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByLabelText("岩角の剣を作る"));
    await canvas.findByLabelText("岩角の剣を外す");
  },
};
