import type { RunRecord } from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Home } from ".";
import { setRecordsData } from "./datasources/records";

/** タイトルと記録の画面。記録は保存しておいたものを読む */
const meta = {
  component: Home,
  // タイトル・記録は盤面（three.js）を描かないので、VRT は盤面の画像を待たない
  tags: ["no-board"],
  title: "home",
} satisfies Meta<typeof Home>;

export default meta;

type Story = StoryObj<typeof meta>;

const RECORDS: RunRecord[] = [
  {
    seed: 7,
    status: "dead",
    depth: 7,
    turn: 812,
    level: 6,
    gold: 120,
    cause: "オーク",
    items: [],
    endedAt: new Date(2026, 11, 26, 9, 30).getTime(),
  },
  {
    seed: 25,
    job: "mage",
    status: "cleared",
    depth: 25,
    turn: 4210,
    level: 19,
    gold: 2400,
    items: ["パン", "剣+2"],
    endedAt: new Date(2026, 11, 25, 22, 0).getTime(),
  },
];

/** タイトル画面（続きのセーブがないとき） */
export const Title: Story = {
  loaders: [() => setRecordsData(RECORDS)],
};

/** タイトルから「記録」を開いたところ */
export const Records: Story = {
  loaders: [() => setRecordsData(RECORDS)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("記録"));
    await canvas.findByText("冒険の記録");
  },
};

/** タイトルから「冒険に出る」を押し、職業を選ぶ画面を開いたところ */
export const Jobs: Story = {
  loaders: [() => setRecordsData(RECORDS)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("冒険に出る"));
    await canvas.findByText("職業を選ぶ");
  },
};
