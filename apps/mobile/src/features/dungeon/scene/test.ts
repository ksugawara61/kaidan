import type { Enemy, GameState } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  type EffectsView,
  type SceneView,
  transformEffects,
  transformHit,
  transformScene,
} from "./transform";

const area = { width: 390, height: 600 };

const enemy = (id: number, x: number, y: number, hp = 5): Enemy => ({
  id,
  kind: "goblin",
  energy: 0,
  pos: { x, y },
  hp,
  maxHp: 10,
  atk: 3,
  def: 0,
});

/** 横 4 マス × 縦 1 マスの床にプレイヤー（x=1）と敵を置いた状態 */
const game = (
  overrides: Partial<
    Pick<
      GameState,
      "enemies" | "turn" | "depth" | "items" | "traps" | "goldPiles"
    >
  > & {
    hp?: number;
  } = {},
): Pick<
  GameState,
  | "map"
  | "visible"
  | "explored"
  | "player"
  | "enemies"
  | "turn"
  | "depth"
  | "items"
  | "knowledge"
  | "traps"
  | "goldPiles"
> => ({
  map: { width: 4, height: 1, tiles: ["floor", "floor", "floor", "floor"] },
  visible: [true, true, true, false],
  explored: [true, true, true, false],
  player: {
    id: 0,
    pos: { x: 1, y: 0 },
    hp: overrides.hp ?? 20,
    maxHp: 20,
    atk: 4,
    def: 1,
  },
  enemies: overrides.enemies ?? [enemy(1, 2, 0)],
  items: overrides.items ?? [],
  traps: overrides.traps ?? [],
  goldPiles: overrides.goldPiles ?? [],
  turn: overrides.turn ?? 1,
  depth: overrides.depth ?? 1,
  knowledge: {
    appearances: { "potion-heal": { name: "青い薬", look: "blue-flask" } },
    identified: [],
    notes: {},
  },
});

describe("dungeon-scene", () => {
  specIt(spec, "scene.tiles", {
    given: {
      desc: "マップの一部だけを探索済みで、その一部が見えている",
      run: () => ({
        ...game(),
        visible: [false, true, true, false],
        explored: [true, true, true, false],
      }),
    },
    when: {
      desc: "3D に並べるマスを決める",
      run: (g) => transformScene(g, area),
    },
    yields: [
      {
        desc: "探索済みのマスだけが並ぶ",
        run: (scene) => expect(scene.tiles.map((t) => t.x)).toEqual([0, 1, 2]),
      },
      {
        desc: "今見えているマスだけが明るい",
        run: (scene) =>
          expect(scene.tiles.map((t) => t.lit)).toEqual([false, true, true]),
      },
    ],
  });

  specIt(spec, "scene.actors", {
    given: {
      desc: "見えている敵と見えていない敵がいる",
      run: () => game({ enemies: [enemy(1, 2, 0), enemy(2, 3, 0)] }),
    },
    when: {
      desc: "3D に並べるキャラクターを決める",
      run: (g) => transformScene(g, area),
    },
    yields: {
      desc: "見えている敵とプレイヤーだけが並ぶ",
      run: (scene: SceneView) =>
        expect(scene.actors.map((a) => a.key)).toEqual(["enemy-1", "player"]),
    },
  });

  specIt(spec, "scene.items", {
    given: {
      desc: "探索済みのマスと、まだ見ていないマスに道具とお金が落ちていて、見つかった罠と見つかっていない罠がある",
      run: () =>
        game({
          items: [
            ...[0, 3].map((x) => ({
              pos: { x, y: 0 },
              item: { id: x + 10, kind: "bread" as const, count: 1, plus: 0 },
            })),
            {
              pos: { x: 2, y: 0 },
              item: { id: 20, kind: "potion-heal", count: 1, plus: 0 },
            },
          ],
          traps: [
            { pos: { x: 0, y: 0 }, kind: "warp", found: true },
            { pos: { x: 2, y: 0 }, kind: "pit", found: false },
          ],
          goldPiles: [
            { pos: { x: 1, y: 0 }, amount: 30 },
            { pos: { x: 3, y: 0 }, amount: 30 },
          ],
        }),
    },
    when: {
      desc: "3D に並べる道具を決める",
      run: (g) => transformScene(g, area),
    },
    yields: [
      {
        desc: "探索済みのマスの道具・お金と、見つかった罠だけが並ぶ",
        run: (scene: SceneView) =>
          expect(scene.items.map((i) => i.key)).toEqual([
            "trap-0",
            "gold-1-0",
            "item-10",
            "item-20",
          ]),
      },
      {
        desc: "薬は冒険ごとの見た目の絵で描く",
        run: (scene: SceneView) =>
          // 青い薬は Tiny Dungeon の 116 番（12 列の 8 列目）
          expect(scene.items[3]?.uv.offsetX).toBeCloseTo(8 / 12),
      },
    ],
  });

  specIt(spec, "effects.attack", {
    given: {
      desc: "プレイヤーが隣の敵を殴って体力を減らした",
      run: () => ({
        previous: game(),
        next: game({ enemies: [enemy(1, 2, 0, 2)], turn: 2 }),
      }),
    },
    when: {
      desc: "前後の状態の差から演出を組み立てる",
      run: ({ previous, next }) => transformEffects(next, previous),
    },
    yields: [
      {
        desc: "プレイヤーが敵のほうへ踏み込む",
        run: (fx) =>
          expect(fx.lunges).toEqual([{ actor: "player", dx: 1, dy: 0 }]),
      },
      {
        desc: "敵の上に減った体力の数字が出る",
        run: (fx) =>
          expect(fx.hits).toEqual([
            transformHit(enemy(1, 2, 0), { amount: 3, player: false }),
          ]),
      },
      {
        desc: "画面は揺れない",
        run: (fx) => expect(fx.shake).toBe(false),
      },
    ],
  });

  specIt(spec, "effects.defeat", {
    given: {
      desc: "プレイヤーが敵を倒した",
      run: () => ({ previous: game(), next: game({ enemies: [], turn: 2 }) }),
    },
    when: {
      desc: "前後の状態の差から演出を組み立てる",
      run: ({ previous, next }) => transformEffects(next, previous),
    },
    yields: {
      desc: "倒れて消える敵の絵が出る",
      run: (fx: EffectsView) =>
        expect(fx.fallen).toMatchObject([{ key: "enemy-1", x: 2, y: 0 }]),
    },
  });

  specIt(spec, "effects.counter", {
    given: {
      desc: "隣で動かなかった敵にプレイヤーが殴られた",
      run: () => ({ previous: game(), next: game({ hp: 16, turn: 2 }) }),
    },
    when: {
      desc: "前後の状態の差から演出を組み立てる",
      run: ({ previous, next }) => transformEffects(next, previous),
    },
    yields: [
      {
        desc: "その敵がプレイヤーのほうへ踏み込む",
        run: (fx) =>
          expect(fx.lunges).toEqual([{ actor: "enemy-1", dx: -1, dy: 0 }]),
      },
      {
        desc: "プレイヤーの上に数字が出て、画面が揺れる",
        run: (fx) => {
          expect(fx.hits).toMatchObject([{ key: "player", player: true }]);
          expect(fx.shake).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "effects.floor", {
    given: {
      desc: "階段を降りて階が変わった",
      run: () => ({
        previous: game(),
        next: game({ depth: 2, hp: 10, enemies: [], turn: 2 }),
      }),
    },
    when: {
      desc: "前後の状態の差から演出を組み立てる",
      run: ({ previous, next }) => transformEffects(next, previous),
    },
    yields: {
      desc: "演出を何も出さない",
      run: (fx: EffectsView) =>
        expect(fx).toEqual({
          nonce: 2,
          lunges: [],
          hits: [],
          fallen: [],
          shake: false,
        }),
    },
  });

  specIt(spec, "digits.split", {
    when: {
      desc: "2 桁のダメージを数字の絵にする",
      run: () => transformHit(enemy(1, 2, 0), { amount: 12, player: false }),
    },
    yields: {
      desc: "1 桁ずつ、中央ぞろえで並ぶ",
      run: (hit) =>
        expect(
          hit.digits.map((d) => ({ x: d.x, offsetX: d.uv.offsetX })),
        ).toEqual([
          { x: -0.5, offsetX: 0.1 },
          { x: 0.5, offsetX: 0.2 },
        ]),
    },
  });
});
