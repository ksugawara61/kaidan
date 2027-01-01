import type {
  Action,
  Enemy,
  GameEvent,
  GameState,
  Item,
  LastStep,
} from "@kaidan/core";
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

const NO_BAG = { equipment: {}, gold: 0, materials: {} };
const LOOKS = {
  "potion-heal": { name: "青い薬", look: "blue-flask" },
} as const;
const BODY = { id: 0, pos: { x: 1, y: 0 }, maxHp: 20, atk: 4, def: 1 };
const HERO = {
  facing: "right",
  level: 1,
  xp: 0,
  fullness: 9,
  maxFullness: 9,
} as const;
const FLOORS = ["floor", "floor", "floor", "floor"] as const;

/** 横 4 マス × 縦 1 マスの床にプレイヤー（x=1）と敵を置いた状態 */
const game = (
  overrides: Partial<GameState> & { hp?: number; inventory?: Item[] } = {},
) => ({
  map: { width: 4, height: 1, tiles: FLOORS },
  visible: [true, true, true, false],
  explored: [true, true, true, false],
  hero: { ...HERO, player: { ...BODY, hp: overrides.hp ?? 20 } },
  enemies: overrides.enemies ?? [enemy(1, 2, 0)],
  items: overrides.items ?? [],
  traps: overrides.traps ?? [],
  goldPiles: overrides.goldPiles ?? [],
  bag: { ...NO_BAG, inventory: overrides.inventory ?? [] },
  turn: overrides.turn ?? 1,
  depth: overrides.depth ?? 1,
  knowledge: { appearances: LOOKS, identified: [], notes: {} },
});

/** 1 手前の状態（previous）とその手（action）・起きたこと（events）を、最後の 1 手にする */
const lastStep = (
  events: readonly GameEvent[],
  options: { previous?: ReturnType<typeof game>; action?: Action } = {},
): LastStep => ({
  action: options.action ?? { type: "wait" },
  // 演出に要る分だけを持つ状態なので、GameState として渡す
  previous: (options.previous ?? game()) as Partial<GameState> as GameState,
  events,
});

const PLAYER = { x: 1, y: 0 };
const GOBLIN = { x: 2, y: 0 };
/** プレイヤーが右隣のゴブリン（id 1）を攻撃した。target を外すと空振り */
const PLAYER_ATTACK = {
  type: "attack",
  attacker: 0,
  from: PLAYER,
  to: GOBLIN,
  target: 1,
} as const;
const GOBLIN_ATTACK = {
  type: "attack",
  attacker: 1,
  from: GOBLIN,
  to: PLAYER,
  target: 0,
} as const;
const hurt = (target: number, amount: number): GameEvent => ({
  type: "damage",
  target,
  pos: target === 0 ? PLAYER : GOBLIN,
  amount,
});

describe("dungeon-effects", () => {
  specIt(spec, "effects.attack", {
    given: {
      desc: "プレイヤーが隣の敵を殴って体力を減らした",
      run: () => lastStep([PLAYER_ATTACK, hurt(1, 3)]),
    },
    when: {
      desc: "起きたことから演出を組み立てる",
      run: (last) => transformEffects(game({ turn: 2 }), last),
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
      run: () =>
        lastStep([
          hurt(1, 5),
          { type: "defeat", target: 1, kind: "goblin", pos: GOBLIN },
        ]),
    },
    when: {
      desc: "起きたことから演出を組み立てる",
      run: (last) => transformEffects(game({ enemies: [], turn: 2 }), last),
    },
    yields: {
      desc: "倒れて消える敵の絵が出る",
      run: (fx: EffectsView) =>
        expect(fx.fallen).toMatchObject([{ key: "enemy-1", x: 2, y: 0 }]),
    },
  });

  specIt(spec, "effects.ranged", {
    given: {
      desc: "矢で離れた敵の体力を減らした（攻撃の踏み込みはない）",
      run: () => lastStep([hurt(1, 2)]),
    },
    when: {
      desc: "起きたことから演出を組み立てる",
      run: (last) => transformEffects(game({ turn: 2 }), last),
    },
    yields: {
      desc: "敵の上に数字は出るが、プレイヤーは踏み込まない",
      run: (fx: EffectsView) => {
        expect(fx.hits.map((h) => h.key)).toEqual(["enemy-1"]);
        expect(fx.lunges).toEqual([]);
      },
    },
  });

  specIt(spec, "effects.counter", {
    given: {
      desc: "隣の敵に 2 回殴られた",
      run: () =>
        lastStep([GOBLIN_ATTACK, hurt(0, 2), GOBLIN_ATTACK, hurt(0, 2)]),
    },
    when: {
      desc: "起きたことから演出を組み立てる",
      run: (last) => transformEffects(game({ hp: 16, turn: 2 }), last),
    },
    yields: [
      {
        desc: "その敵がプレイヤーのほうへ 1 回踏み込む",
        run: (fx) =>
          expect(fx.lunges).toEqual([{ actor: "enemy-1", dx: -1, dy: 0 }]),
      },
      {
        desc: "プレイヤーの上に合わせた数字が 1 つ出て、画面が揺れる",
        run: (fx) => {
          expect(fx.hits).toEqual([
            transformHit({ id: 0, pos: PLAYER }, { amount: 4, player: true }),
          ]);
          expect(fx.shake).toBe(true);
        },
      },
    ],
  });

  specIt(spec, "effects.floor", {
    given: {
      desc: "階段を降りて階が変わった",
      run: () => lastStep([], { action: { type: "descend" } }),
    },
    when: {
      desc: "起きたことから演出を組み立てる",
      run: (last) =>
        transformEffects(game({ depth: 2, enemies: [], turn: 2 }), last),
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
          swing: undefined,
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
      desc: "矢を投げる・杖を振る・火の玉を唱える手の演出をそれぞれ組み立てる",
      run: (g) => ({
        arrow: transformEffects(
          g,
          lastStep([], { previous: g, action: { type: "throw", item: 30 } }),
        ),
        zap: transformEffects(
          g,
          lastStep([], { previous: g, action: { type: "use", item: 31 } }),
        ),
        cast: transformEffects(
          g,
          lastStep([], {
            previous: g,
            action: { type: "skill", skill: "fireball" },
          }),
        ),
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
        desc: "杖と火の玉は絵のない光の玉で飛ぶ",
        run: ({ zap, cast }) => {
          expect(zap.projectiles).toHaveLength(1);
          expect(zap.projectiles[0]?.uv).toBeUndefined();
          expect(cast.projectiles[0]).toMatchObject({ to: { x: 2, y: 0 } });
          expect(cast.projectiles[0]?.uv).toBeUndefined();
        },
      },
    ],
  });
  specIt(spec, "effects.swing", {
    given: {
      desc: "右を向いて攻撃し、相手がいなかった・敵に当たった",
      run: () => {
        const { target: _, ...swing } = PLAYER_ATTACK;
        return [lastStep([swing]), lastStep([PLAYER_ATTACK, hurt(1, 3)])];
      },
    },
    when: {
      desc: "起きたことから演出を組み立てる",
      run: (cases) =>
        cases.map((last) => transformEffects(game({ turn: 2 }), last)),
    },
    yields: [
      {
        desc: "相手がいなければ右隣のマスに空振りの軌跡を出し、プレイヤーが右へ踏み込む",
        run: ([air]: EffectsView[]) => {
          expect(air?.swing).toEqual({ x: 2, y: 0, dx: 1, dy: 0 });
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
    ],
  });
});
