import { newGame, summarizeGame } from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Skills } from ".";

/** 技の画面。盤面は描かず、職業と満腹度から技の並びだけを描く */
const meta = {
  component: Skills,
  tags: ["no-board"],
  title: "dungeon/skills",
} satisfies Meta<typeof Skills>;

export default meta;

type Story = StoryObj<typeof meta>;

const SEED = 20261225;

/** Lv 8 の魔法使いで満腹度 10。満腹度の足りない雷は押せない */
export const Mage: Story = {
  args: {
    summary: summarizeGame({
      ...newGame(SEED, "mage"),
      hero: { ...newGame(SEED, "mage").hero, level: 8, fullness: 10 },
    }),
    onClose: () => undefined,
    onAction: () => undefined,
  },
};

/** 僧侶。技は「祈る」だけ */
export const Priest: Story = {
  args: {
    summary: summarizeGame(newGame(SEED, "priest")),
    onClose: () => undefined,
    onAction: () => undefined,
  },
};

/** Lv 7 の戦士。技は最大体力の 15% を体力で払い、今払う量と見出しに体力が出る */
export const Warrior: Story = {
  args: {
    summary: summarizeGame({
      ...newGame(SEED, "warrior"),
      hero: { ...newGame(SEED, "warrior").hero, level: 7 },
    }),
    onClose: () => undefined,
    onAction: () => undefined,
  },
};
