import type { Enemy, GameState } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import { type EffectsView, transformEffects, transformHit } from "./transform";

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
  overrides: Partial<GameState> & { hp?: number } = {},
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
  | "facing"
  | "inventory"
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
  facing: "right",
  inventory: overrides.inventory ?? [],
  turn: overrides.turn ?? 1,
  depth: overrides.depth ?? 1,
  knowledge: {
    appearances: { "potion-heal": { name: "青い薬", look: "blue-flask" } },
    identified: [],
    notes: {},
  },
});

/** 右隣（3, 2）にいる敵 */
const neighbor = (kind: "rat" | "shopkeeper", hp: number) => ({
  id: 1,
  kind,
  pos: { x: 3, y: 2 },
  hp,
  maxHp: 5,
  atk: 1,
  def: 0,
  energy: 0,
});

describe("dungeon-effects", () => {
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
          projectiles: [],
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
  specIt(spec, "effects.projectile", {
    given: {
      desc: "右を向き、右隣に敵がいて、矢と杖を持っている",
      run: () =>
        game({
          inventory: [
            { id: 30, kind: "arrow", count: 5, plus: 0 },
            { id: 31, kind: "staff-bolt", count: 3, plus: 0 },
          ],
        }),
    },
    when: {
      desc: "矢を投げる・杖を振る手の演出をそれぞれ組み立てる",
      run: (g) => ({
        arrow: transformEffects(g, g, { type: "throw", item: 30 }),
        zap: transformEffects(g, g, { type: "use", item: 31 }),
      }),
    },
    yields: [
      {
        desc: "矢はプレイヤーから最初の敵のマスまで、矢の絵で飛ぶ",
        run: ({ arrow }) => {
          expect(arrow.projectiles[0]).toMatchObject({
            from: { x: 1, y: 0 },
            to: { x: 2, y: 0 },
          });
          expect(arrow.projectiles[0]?.uv).toBeDefined();
        },
      },
      {
        desc: "杖は絵のない光の玉で飛ぶ",
        run: ({ zap }) => {
          expect(zap.projectiles).toHaveLength(1);
          expect(zap.projectiles[0]?.uv).toBeUndefined();
        },
      },
    ],
  });
  specIt(spec, "effects.swing", {
    given: {
      desc: "右を向き、右隣に敵がいない・敵がいる・怒っていない店主がいる",
      run: () => {
        const before = {
          depth: 1,
          turn: 1,
          facing: "right" as const,
          player: {
            id: 0,
            pos: { x: 2, y: 2 },
            hp: 10,
            maxHp: 10,
            atk: 3,
            def: 0,
          },
          map: { width: 5, height: 5, tiles: [] },
          inventory: [],
          knowledge: { appearances: {}, identified: [], notes: {} },
        };
        return [
          [{ ...before, enemies: [] }, []],
          [{ ...before, enemies: [neighbor("rat", 5)] }, [neighbor("rat", 2)]],
          [
            { ...before, enemies: [neighbor("shopkeeper", 5)] },
            [neighbor("shopkeeper", 5)],
          ],
        ] as const;
      },
    },
    when: {
      desc: "攻撃した手の前後の差から演出を組み立てる",
      run: (cases) =>
        cases.map(([before, after]) =>
          transformEffects(
            { ...before, turn: 2, enemies: [...after] },
            before as never,
            { type: "attack" },
          ),
        ),
    },
    yields: [
      {
        desc: "敵がいなければ右隣のマスに空振りの軌跡を出し、プレイヤーが右へ踏み込む",
        run: ([air]: EffectsView[]) => {
          expect(air?.swing).toEqual({ x: 3, y: 2, dx: 1, dy: 0 });
          expect(air?.lunges).toEqual([{ actor: "player", dx: 1, dy: 0 }]);
          expect(air?.hits).toEqual([]);
        },
      },
      {
        desc: "敵に当たれば空振りの軌跡は出さず、ダメージの数字を出す",
        run: ([, hit]: EffectsView[]) => {
          expect(hit?.swing).toBeUndefined();
          expect(hit?.hits.map((h) => h.key)).toEqual(["enemy-1"]);
        },
      },
      {
        desc: "店主に話しかけた手では空振りの軌跡を出さない",
        run: ([, , talk]: EffectsView[]) => expect(talk?.swing).toBeUndefined(),
      },
    ],
  });
});
