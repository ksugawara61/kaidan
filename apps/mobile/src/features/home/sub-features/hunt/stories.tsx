import type { RunRecord } from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Hunt } from ".";
import { setHuntedRunData } from "./datasources/hunt";

/**
 * ボスを倒したときの討伐レポート。前に倒した冒険を図鑑に足しておき、いま終わった冒険（record）を渡して描く。
 * 大きさはシードで決まる（岩角の獣 11: 2.71 m、苔の大蛙 1: 1.50 m・4: 1.41 m・12: 1.76 m、
 * 霜の大狼 3: 2.84 m・6: 3.17 m、灰の竜 2: 8.88 m・9: 9.54 m）
 */
const meta = {
  component: Hunt,
  // 討伐レポートは盤面（three.js）を描かないので、VRT は盤面の画像を待たない
  tags: ["no-board"],
  title: "home/hunt",
} satisfies Meta<typeof Hunt>;

export default meta;

type Story = StoryObj<typeof meta>;

/** dungeon でボスを倒した冒険（シード seed、終わった時刻は seed 秒） */
const cleared = (seed: number, dungeon: RunRecord["dungeon"]): RunRecord => ({
  seed,
  job: "swordsman",
  dungeon,
  status: "cleared",
  depth: 5,
  turn: 900,
  level: 8,
  gold: 300,
  items: [],
  endedAt: seed * 1000,
});

/** 前に倒した冒険（earlier）を図鑑に足してから、いま終わった冒険（record）のレポートを出す */
const hunt = (record: RunRecord, earlier: RunRecord[] = []): Story => ({
  args: { record },
  loaders: [
    async () => {
      for (const r of earlier) await setHuntedRunData(r);
    },
  ],
});

/** 岩角の獣を初めて倒した（「初討伐！」） */
export const HornedBeast: Story = hunt(cleared(11, "shallow"));

/** 3 回目の苔の大蛙が、これまでの最大を超えた（「最大記録を更新！」） */
export const MossToad: Story = hunt(cleared(12, "moss"), [
  cleared(1, "moss"),
  cleared(4, "moss"),
]);

/** 2 回目の霜の大狼が、これまでの最大を超えた */
export const FrostWolf: Story = hunt(cleared(6, "frost"), [
  cleared(3, "frost"),
]);

/** 2 回目の灰の竜は、これまでの最大より小さかった（金の印なし） */
export const AshDragon: Story = hunt(cleared(2, "deep"), [cleared(9, "deep")]);

/** 触れて閉じた。レポートは消え、下の結果（ここでは何もない）に進む */
export const Closed: Story = {
  ...HornedBeast,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByLabelText("結果へ進む"));
    if (canvas.queryByText("討伐レポート"))
      throw new Error("閉じても討伐レポートが残っている");
  },
};
