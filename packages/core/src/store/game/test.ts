import { specIt } from "spec-contract/vitest";
import { describe, expect, type Mock, vi } from "vitest";
import { fixture } from "../../domain/game/rules/turn/fixture.ts";
import { step } from "../../domain/game/rules/turn/index.ts";
import { spec } from "./spec.ts";
import { createGameStore, type StoreListener } from "./store.ts";

const attack = { type: "attack", dir: "right" } as const;
const board = () => fixture(["#####", "#@o.#", "#####"]);

describe("store", () => {
  specIt(spec, "dispatch", {
    given: {
      desc: "状態から作った store を購読している",
      run: () => {
        const store = createGameStore(board());
        const listener = vi.fn<StoreListener>();
        store.subscribe(listener);
        return { store, listener };
      },
    },
    when: {
      desc: "行動を dispatch する",
      run: (g) => {
        g.store.dispatch(attack);
        return g;
      },
    },
    yields: [
      {
        desc: "状態が step の結果に入れ替わる",
        run: ({ store }) =>
          expect(store.getState().game).toEqual(step(board(), attack).state),
      },
      {
        desc: "最後の 1 手として、その手・1 手前の状態・起きたことを持つ",
        run: ({ store }) =>
          expect(store.getState().last).toEqual({
            action: attack,
            previous: board(),
            events: step(board(), attack).events,
          }),
      },
      {
        desc: "購読側に新しい値が 1 回届く",
        run: ({ store, listener }) => {
          expect(listener).toHaveBeenCalledOnce();
          expect(listener).toHaveBeenCalledWith(store.getState());
        },
      },
    ],
  });

  specIt(spec, "unchanged", {
    given: {
      desc: "冒険が終わった状態から作った store を購読している",
      run: () => {
        const store = createGameStore({ ...board(), status: "dead" });
        const listener = vi.fn<StoreListener>();
        store.subscribe(listener);
        return { store, listener, before: store.getState() };
      },
    },
    when: {
      desc: "行動を dispatch する",
      run: (g) => {
        g.store.dispatch(attack);
        return g;
      },
    },
    yields: {
      desc: "状態は変わらず、購読側にも届かない",
      run: ({ store, listener, before }) => {
        expect(store.getState()).toBe(before);
        expect(listener).not.toHaveBeenCalled();
      },
    },
  });

  specIt(spec, "unsubscribe", {
    given: {
      desc: "購読をやめた",
      run: () => {
        const store = createGameStore(board());
        const listener = vi.fn<StoreListener>();
        store.subscribe(listener)();
        return { store, listener };
      },
    },
    when: {
      desc: "行動を dispatch する",
      run: (g) => {
        g.store.dispatch(attack);
        return g;
      },
    },
    yields: {
      desc: "購読側に届かない",
      run: ({ listener }: { listener: Mock<StoreListener> }) =>
        expect(listener).not.toHaveBeenCalled(),
    },
  });
});
