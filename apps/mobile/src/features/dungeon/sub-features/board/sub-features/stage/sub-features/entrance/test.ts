import type { Pos } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type EntranceShotView, transformEntranceShot } from "./transform";

/** 最下階の大部屋（16 × 10）のボスの真ん中。手前の壁の外の端はボスから 6 マス下で、高さは 0.7 */
const BOSS: Pos = { x: 25.5, y: 13.5 };
const WALL = { front: 6, height: 0.7 };

/** 始めてから t 秒のカメラ */
const at = (t: number, still = false) =>
  transformEntranceShot(BOSS, { t, still });

/** 低い視点のカメラの高さと、カメラから注視点を見る線の、手前の壁の外の端での高さ */
const lift = (s: EntranceShotView) => ({
  height: s.look.y + Math.sin(s.pitch) * s.distance,
  overWall: s.look.y + Math.tan(s.pitch) * WALL.front,
});

describe("dungeon-stage-entrance", () => {
  specIt(spec, "dolly", {
    when: {
      desc: "登場シーンの始めと、ボスへ進み終えたときのカメラを決める",
      run: () => [at(0), at(1.6)] as const,
    },
    yields: [
      {
        desc: "始めはボスの 6 マス手前を、ボスへ進み終えるとボスの真正面を見る",
        run: ([start, stop]: readonly EntranceShotView[]) => {
          expect(start?.look.x).toBeCloseTo(BOSS.x - 6);
          expect(stop?.look.x).toBeCloseTo(BOSS.x);
          expect(stop?.look.z).toBe(BOSS.y);
        },
      },
      {
        desc: "進むほどカメラは低くなり、見下ろす角度が浅くなる",
        run: ([start, stop]: readonly EntranceShotView[]) => {
          if (!start || !stop) throw new Error("no shot");
          expect(lift(stop).height).toBeLessThan(lift(start).height);
          expect(stop.pitch).toBeLessThan(start.pitch);
        },
      },
      {
        desc: "いつもの視点は混ぜない",
        run: (shots: readonly EntranceShotView[]) =>
          expect(shots.map((s) => s.blend)).toEqual([1, 1]),
      },
    ],
  });

  specIt(spec, "wall", {
    given: {
      desc: "ボスから 6 マス手前に、部屋の手前の壁（高さ 0.7）の外の端がある",
      run: () => Array.from({ length: 40 }, (_, i) => i / 10),
    },
    when: {
      desc: "登場シーンのあいだのカメラを決める",
      run: (times: number[]) => times.map((t) => at(t)),
    },
    yields: {
      desc: "カメラからボスを見る線は、手前の壁より上を通る",
      run: (shots: EntranceShotView[]) =>
        shots
          .filter((s) => s.blend === 1)
          .forEach((s) =>
            expect(lift(s).overWall).toBeGreaterThan(WALL.height),
          ),
    },
  });

  specIt(spec, "roar", {
    when: {
      desc: "ボスへ進み終える前と、進み終えた直後のカメラを決める",
      run: () => [at(1.5), at(1.7)] as const,
    },
    yields: [
      {
        desc: "進み終える前は吠えず、揺れない",
        run: ([before]: readonly EntranceShotView[]) =>
          expect(before).toMatchObject({ roar: false, shake: 0 }),
      },
      {
        desc: "進み終えた直後はボスが吠え、画面が揺れる",
        run: ([, after]: readonly EntranceShotView[]) => {
          expect(after?.roar).toBe(true);
          expect(after?.shake).toBeGreaterThan(0);
        },
      },
    ],
  });

  specIt(spec, "back", {
    when: {
      desc: "名前を出して待ち終えたあとのカメラを決める",
      run: () => [at(3.3), at(3.6), at(3.9)] as const,
    },
    yields: [
      {
        desc: "いつもの視点へ少しずつ戻り、流し終えるといつもの視点だけになる",
        run: (shots: readonly EntranceShotView[]) => {
          const [hold, half, end] = shots.map((s) => s.blend);
          expect(hold).toBe(1);
          expect(half).toBeGreaterThan(0);
          expect(half).toBeLessThan(1);
          expect(end).toBeCloseTo(0);
        },
      },
      {
        desc: "流し終えたことが分かる",
        run: (shots: readonly EntranceShotView[]) =>
          expect(shots.map((s) => s.done)).toEqual([false, false, true]),
      },
    ],
  });

  specIt(spec, "still", {
    given: { desc: "視差効果を減らす設定", run: () => true },
    when: {
      desc: "登場シーンの始めと終わりのころのカメラを決める",
      run: (still: boolean) => [at(0, still), at(5, still)] as const,
    },
    yields: [
      {
        desc: "始めからボスの真正面を見て、いつもの視点は混ぜない",
        run: ([start]: readonly EntranceShotView[]) => {
          expect(start?.look.x).toBeCloseTo(BOSS.x);
          expect(start?.blend).toBe(1);
        },
      },
      {
        desc: "揺らさず、吠えたコマで止める",
        run: (shots: readonly EntranceShotView[]) =>
          shots.forEach((s) =>
            expect(s).toMatchObject({ shake: 0, roar: true }),
          ),
      },
      {
        desc: "流し終えず、名前の窓を閉じるまでボスを映す",
        run: (shots: readonly EntranceShotView[]) =>
          expect(shots.map((s) => s.done)).toEqual([false, false]),
      },
    ],
  });
});
