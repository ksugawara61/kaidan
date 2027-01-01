import type { Action } from "../../domain/game/action.ts";
import { step } from "../../domain/game/rules/turn/index.ts";
import type { GameEvent, GameState } from "../../domain/game/types.ts";

/** 最後の 1 手。その手（action）と、1 手前の状態と、その手で起きたこと */
export type LastStep = {
  readonly action: Action;
  readonly previous: GameState;
  readonly events: readonly GameEvent[];
};

/** store が持つ値。今の状態と、最後の 1 手（まだ 1 手も進めていなければ undefined） */
export type StoreState = {
  readonly game: GameState;
  readonly last?: LastStep;
};

export type StoreListener = (state: StoreState) => void;

/**
 * ゲームの状態を 1 つだけ持つ入れ物（flux の store）。画面は getState で読み、
 * 行動は dispatch で渡し、変わったことは subscribe で受け取る。状態を変えるのは step（reducer）だけ
 */
export type GameStore = {
  readonly getState: () => StoreState;
  readonly dispatch: (action: Action) => void;
  /** 状態が変わるたびに listener を呼ぶ。戻り値を呼ぶと購読をやめる */
  readonly subscribe: (listener: StoreListener) => () => void;
};

/**
 * initial から始まる store を作る。dispatch した手で状態が変わらなかった
 * （冒険が終わっている・階段の上にいないのに降りるなど）ときは、購読側に知らせない
 */
export const createGameStore = (initial: GameState): GameStore => {
  let current: StoreState = { game: initial };
  const listeners = new Set<StoreListener>();
  return {
    getState: () => current,
    dispatch: (action) => {
      const previous = current.game;
      const { state, events } = step(previous, action);
      if (state === previous) return;
      current = { game: state, last: { action, previous, events } };
      for (const listener of listeners) listener(current);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
