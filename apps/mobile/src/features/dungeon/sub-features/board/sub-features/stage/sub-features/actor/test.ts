import type { GameState } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  type ActorPlaceView,
  transformEnemyPlace,
  transformEnemySeen,
} from "./transform";

const at = { x: 4, y: 2 };

describe("dungeon-actor", () => {
  specIt(spec, "place.boss", {
    given: {
      desc: "左上が (4, 2) のボスと、(4, 2) のネズミ",
      run: () => [
        { kind: "horned-beast" as const, pos: at },
        { kind: "rat" as const, pos: at },
      ],
    },
    when: {
      desc: "板を立てる位置と大きさを決める",
      run: (enemies) => enemies.map(transformEnemyPlace),
    },
    yields: [
      {
        desc: "ボスは 2 × 2 の真ん中の (4.5, 2.5) に 2 倍で立てる",
        run: ([boss]: ActorPlaceView[]) =>
          expect(boss).toEqual({ x: 4.5, y: 2.5, scale: 2 }),
      },
      {
        desc: "ネズミはそのマスに等倍で立てる",
        run: ([, rat]: ActorPlaceView[]) =>
          expect(rat).toEqual({ x: 4, y: 2, scale: 1 }),
      },
    ],
  });

  specIt(spec, "seen.boss", {
    given: {
      desc: "左上が (4, 2) のボスで、右下の (5, 3) だけが見えている",
      run: () => {
        const visible = Array.from({ length: 8 * 5 }, () => false);
        visible[3 * 8 + 5] = true;
        return { map: { width: 8, height: 5, tiles: [] }, visible };
      },
    },
    when: {
      desc: "見えているかを決める",
      run: (view: Pick<GameState, "map" | "visible">) => ({
        boss: transformEnemySeen({ kind: "horned-beast", pos: at }, view),
        rat: transformEnemySeen({ kind: "rat", pos: at }, view),
      }),
    },
    yields: {
      desc: "見えている（ふつうの敵なら左上のマスで見るので見えない）",
      run: (seen: { boss: boolean; rat: boolean }) =>
        expect(seen).toEqual({ boss: true, rat: false }),
    },
  });
});
