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
    dungeon: "shallow",
    status: "cleared",
    depth: 5,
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

/** タイトルから「討伐図鑑」を開いたところ（図鑑を保存していないので、記録の岩角の獣の 1 回から作る） */
export const Bestiary: Story = {
  loaders: [() => setRecordsData(RECORDS)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("討伐図鑑"));
    await canvas.findByText("討伐 1 回");
  },
};

/** タイトルから「記録」を開いたところ */
export const Records: Story = {
  loaders: [() => setRecordsData(RECORDS)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("記録"));
    await canvas.findByText("冒険の記録");
  },
};

/** タイトルから「冒険に出る」を押し、ダンジョンを選ぶ画面を開いたところ */
export const Dungeons: Story = {
  loaders: [() => setRecordsData(RECORDS)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("冒険に出る"));
    await canvas.findByText("ダンジョンを選ぶ");
  },
};

/** ダンジョンを選び、職業を選ぶ画面を開いたところ */
export const Jobs: Story = {
  loaders: [() => setRecordsData(RECORDS)],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("冒険に出る"));
    await userEvent.click(await canvas.findByText("灰の深淵"));
    await canvas.findByText("職業を選ぶ");
  },
};

/**
 * 職業を選ぶ画面で name の職業を押し、冒険を始めたところ。選んだ職業で始まったことを、
 * 最大体力（hp）と「技」のボタンの有無（skill）で確かめる。シードは Date.now なので固定する
 */
const pickJob = (name: string, hp: string, skill: boolean): Story => ({
  tags: ["!no-board"],
  loaders: [() => setRecordsData([])],
  beforeEach: () => {
    const now = Date.now;
    Date.now = () => 7;
    return () => {
      Date.now = now;
    };
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByText("冒険に出る"));
    await userEvent.click(await canvas.findByText("灰の深淵"));
    await userEvent.click(await canvas.findByText(name));
    await canvas.findByText(hp);
    if (skill) await canvas.findByLabelText("技");
    else if (canvas.queryByLabelText("技"))
      throw new Error(`${name}に「技」のボタンがある`);
  },
});

/** 剣士を選んで始めたところ（体力 20・技なし） */
export const PickSwordsman: Story = pickJob("剣士", "20/20", false);

/** 戦士を選んで始めたところ（体力 24・技あり） */
export const PickWarrior: Story = pickJob("戦士", "24/24", true);

/** 魔法使いを選んで始めたところ（体力 14・技あり） */
export const PickMage: Story = pickJob("魔法使い", "14/14", true);

/** 僧侶を選んで始めたところ（体力 20・技あり） */
export const PickPriest: Story = pickJob("僧侶", "20/20", true);
