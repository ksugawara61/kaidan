import type { GameState } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  type ActorPlaceView,
  type EnemyFacingView,
  transformAimAt,
  transformEnemyFacing,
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

  specIt(spec, "facing.boss", {
    given: {
      desc: "左上が (4, 2) のボス",
      run: () => ({ kind: "horned-beast" as const, pos: at }),
    },
    when: {
      desc: "右の列の 2 マス下・左の列の上・右隣の列の外の下にプレイヤーがいるときの向きを決める",
      run: (boss) =>
        [
          { x: 5, y: 5 },
          { x: 4, y: 0 },
          { x: 6, y: 5 },
          { x: 2, y: 3 },
        ].map((pos) => transformEnemyFacing(boss, { pos })),
    },
    yields: [
      {
        desc: "占める 2 列のどちらかで下にいれば正面、上にいれば背面",
        run: ([down, up]: EnemyFacingView[]) => {
          expect(down).toEqual({ row: 1, flip: false });
          expect(up).toEqual({ row: 2, flip: false });
        },
      },
      {
        desc: "列の外なら、斜めでも横向きでプレイヤーのほうへ向く",
        run: ([, , downRight, left]: EnemyFacingView[]) => {
          expect(downRight).toEqual({ row: 0, flip: false });
          expect(left).toEqual({ row: 0, flip: true });
        },
      },
    ],
  });

  specIt(spec, "aim.dir", {
    given: {
      desc: "左上が (4, 2) のボス",
      run: () => ({ pos: at }),
    },
    when: {
      desc: "下・左上へ大技を放つときに絵を向ける先を決める",
      run: (boss) =>
        (["down", "up-left"] as const).map((dir) => transformAimAt(boss, dir)),
    },
    yields: {
      desc: "左上のマスから、その向きへ 3 マス先",
      run: (looks: { x: number; y: number }[]) =>
        expect(looks).toEqual([
          { x: 4, y: 5 },
          { x: 1, y: -1 },
        ]),
    },
  });
});
