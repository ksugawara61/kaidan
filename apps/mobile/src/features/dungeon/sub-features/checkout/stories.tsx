import { newGame, summarizeGame } from "@kaidan/core";
import type { Meta, StoryObj } from "@storybook/react";
import { Checkout } from ".";

/** 店主の確認の窓。盤面は描かず、確認の中身（代金・買い取り値・払えるか）から窓だけを描く */
const meta = {
  component: Checkout,
  tags: ["no-board"],
  title: "dungeon/checkout",
} satisfies Meta<typeof Checkout>;

export default meta;

type Story = StoryObj<typeof meta>;

const start = summarizeGame(newGame(20261225));

/** 50 ゴールドの代金。お金は足りる */
export const Pay: Story = {
  args: {
    summary: { ...start, checkout: { owed: 50, sales: 0, canPay: true } },
    onAction: () => undefined,
  },
};

/** 50 ゴールドの代金。お金が足りず「払う」を押せない */
export const Short: Story = {
  args: {
    summary: { ...start, checkout: { owed: 50, sales: 0, canPay: false } },
    onAction: () => undefined,
  },
};

/** 払う物はなく、置いた物を 25 ゴールドで買い取る */
export const Sell: Story = {
  args: {
    summary: { ...start, checkout: { owed: 0, sales: 25, canPay: true } },
    onAction: () => undefined,
  },
};
