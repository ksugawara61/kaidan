import type { Enemy, GameState, Item } from "@kaidan/core";
import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import { spec } from "./spec";
import {
  type FramesView,
  type SceneView,
  transformEnemyFrames,
  transformHeroFrames,
  transformScene,
  transformTint,
} from "./transform";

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
  overrides: Partial<GameState> & { hp?: number; inventory?: Item[] } = {},
): Pick<
  GameState,
  | "map"
  | "visible"
  | "explored"
  | "hero"
  | "enemies"
  | "turn"
  | "depth"
  | "items"
  | "knowledge"
  | "traps"
  | "goldPiles"
  | "materialPiles"
  | "bag"
  | "job"
> => ({
  map: { width: 4, height: 1, tiles: ["floor", "floor", "floor", "floor"] },
  visible: [true, true, true, false],
  explored: [true, true, true, false],
  hero: {
    player: {
      id: 0,
      pos: { x: 1, y: 0 },
      hp: overrides.hp ?? 20,
      maxHp: 20,
      atk: 4,
      def: 1,
    },
    facing: "right",
    level: 1,
    xp: 0,
    fullness: 100,
    maxFullness: 100,
  },
  enemies: overrides.enemies ?? [enemy(1, 2, 0)],
  items: overrides.items ?? [],
  traps: overrides.traps ?? [],
  goldPiles: overrides.goldPiles ?? [],
  materialPiles: [],
  job: "swordsman",
  bag: {
    inventory: overrides.inventory ?? [],
    equipment: {},
    gold: 0,
    materials: {},
  },
  turn: overrides.turn ?? 1,
  depth: overrides.depth ?? 1,
  knowledge: {
    appearances: { "potion-heal": { name: "青い薬", look: "blue-flask" } },
    identified: [],
    notes: {},
  },
});

describe("dungeon-stage", () => {
  specIt(spec, "scene.actors", {
    given: {
      desc: "見えている敵と見えていない敵がいる",
      run: () => game({ enemies: [enemy(1, 2, 0), enemy(2, 3, 0)] }),
    },
    when: {
      desc: "3D に並べるキャラクターを決める",
      run: (g) => transformScene(g),
    },
    yields: {
      desc: "見えている敵とプレイヤーだけが並び、右を向いたプレイヤーだけが向きの印の角度 0 を持つ",
      run: ({ actors }: SceneView) => {
        expect(actors.map((a) => a.key)).toEqual(["enemy-1", "player"]);
        expect(actors.map((a) => a.facing)).toEqual([undefined, 0]);
      },
    },
  });

  specIt(spec, "scene.items", {
    given: {
      desc: "探索済みのマスと、まだ見ていないマスに道具とお金と素材が落ちていて、見つかった罠と見つかっていない罠がある",
      run: () => ({
        ...game({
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
        materialPiles: [
          { pos: { x: 2, y: 0 }, kind: "bone" as const },
          { pos: { x: 3, y: 0 }, kind: "scrap" as const },
        ],
      }),
    },
    when: {
      desc: "3D に並べる道具を決める",
      run: (g) => transformScene(g),
    },
    yields: [
      {
        desc: "探索済みのマスの道具・お金・素材と、見つかった罠だけが並ぶ",
        run: (scene: SceneView) =>
          expect(scene.items.map((i) => i.key)).toEqual([
            "trap-0",
            "gold-1-0",
            "material-2-0",
            "item-10",
            "item-20",
          ]),
      },
      {
        desc: "薬は冒険ごとの見た目の絵で描く",
        run: (scene: SceneView) =>
          // 青いフラスコは床の物の絵（8 列）の 4 列目
          expect(scene.items[4]?.uv.offsetX).toBeCloseTo(3 / 8),
      },
      {
        desc: "床の素材は素材の絵で描く",
        run: (scene: SceneView) =>
          // 獣の骨は床の物の絵（8 列 4 段）の 3 段目の 8 列目
          expect(scene.items[2]?.uv).toMatchObject({
            offsetX: 7 / 8,
            offsetY: 1 / 4,
          }),
      },
    ],
  });

  specIt(spec, "tint", {
    when: {
      desc: "状態異常のないキャラクター・眠っているキャラクター・眠って混乱しているキャラクターの色を決める",
      run: () => ({
        none: transformTint({}),
        sleep: transformTint({ conditions: { sleep: 3 } }),
        both: transformTint({ conditions: { confused: 2, sleep: 3 } }),
      }),
    },
    yields: [
      {
        desc: "状態異常がなければ白",
        run: ({ none }) => expect(none).toBe("#ffffff"),
      },
      {
        desc: "眠っていれば青く、いくつもかかっていれば眠りの色を優先する",
        run: ({ sleep, both }) => {
          expect(sleep).toBe("#7f8cff");
          expect(both).toBe(sleep);
        },
      },
    ],
  });

  specIt(spec, "hero.frames", {
    when: {
      desc: "プレイヤーが下・上・右・左・右上・左下を向いたときの絵を決める",
      run: () =>
        (["down", "up", "right", "left", "up-right", "down-left"] as const).map(
          (dir) => transformHeroFrames(dir, "swordsman"),
        ),
    },
    yields: [
      {
        desc: "下・上・右・左はそれぞれ別の段の絵になり、右上は右、左下は左と同じ段になる",
        run: (frames: FramesView[]) => {
          const rows = frames.map((f) => f.idle[0]?.offsetY);
          expect(new Set(rows.slice(0, 4)).size).toBe(4);
          expect(rows[4]).toBe(rows[2]);
          expect(rows[5]).toBe(rows[3]);
        },
      },
      {
        desc: "待機 2・歩き 4・攻撃 2 コマが、左から順に並ぶ",
        run: ([down]: FramesView[]) => {
          const cols = [
            ...(down?.idle ?? []),
            ...(down?.walk ?? []),
            ...(down?.attack ?? []),
          ].map((uv) => uv.offsetX * 8);
          expect(cols).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
        },
      },
    ],
  });

  specIt(spec, "hero.jobs", {
    when: {
      desc: "剣士・戦士・魔法使い・僧侶が下を向いたときの絵を決める",
      run: () =>
        (["swordsman", "warrior", "mage", "priest"] as const).map((job) =>
          transformHeroFrames("down", job),
        ),
    },
    yields: [
      {
        desc: "職業ごとに別の段の絵になる",
        run: (frames: FramesView[]) => {
          const rows = frames.map((f) => f.idle[0]?.offsetY);
          expect(new Set(rows).size).toBe(4);
        },
      },
    ],
  });

  specIt(spec, "enemy.frames", {
    given: {
      desc: "敵の左にプレイヤーがいるときと、右にいるとき",
      run: () => ({ kind: "goblin" as const, pos: { x: 5, y: 3 } }),
    },
    when: {
      desc: "敵の絵を決める",
      run: (goblin) =>
        [
          { x: 2, y: 3 },
          { x: 8, y: 3 },
        ].map((pos) => transformEnemyFrames(goblin, { pos })),
    },
    yields: {
      desc: "右向きに描いた絵を、プレイヤーが左にいるときだけ左右反転して貼る",
      run: ([left, right]: FramesView[]) => {
        expect(left?.sheet).toBe("enemies");
        expect(left?.idle[0]?.repeatX).toBeLessThan(0);
        expect(right?.idle[0]?.repeatX).toBeGreaterThan(0);
      },
    },
  });

  specIt(spec, "enemy.facing", {
    given: {
      desc: "敵の下・上・右下・左上にプレイヤーがいるとき",
      run: () => ({ kind: "goblin" as const, pos: { x: 5, y: 3 } }),
    },
    when: {
      desc: "敵の絵を決める",
      // 下・上・右下・左上と、比べるための右（横向き）。待機の 1 コマ目で比べる
      run: (goblin) =>
        [
          { x: 5, y: 6 },
          { x: 5, y: 1 },
          { x: 7, y: 5 },
          { x: 3, y: 1 },
          { x: 8, y: 3 },
        ].flatMap((pos) =>
          transformEnemyFrames(goblin, { pos }).idle.slice(0, 1),
        ),
    },
    yields: [
      {
        desc: "下にいれば正面、上にいれば背面の段の絵を、左右反転せずに貼る",
        run: (uvs: FramesView["idle"]) => {
          // 横向きの段から何段下か（UV は下から数えるので offsetY が小さいほど下の段）
          const top = Math.max(...uvs.map((u) => u.offsetY));
          const rows = uvs.map((u) =>
            Math.round((top - u.offsetY) / u.repeatY),
          );
          expect(rows).toEqual([1, 2, 0, 0, 0]);
          expect(uvs.slice(0, 2).every((u) => u.repeatX > 0)).toBe(true);
        },
      },
      {
        desc: "斜めにいれば横向きの段の絵を、プレイヤーのほうへ向けて貼る",
        run: (uvs: FramesView["idle"]) => {
          const flipped = uvs.map((u) => u.repeatX < 0);
          expect(flipped).toEqual([false, false, false, true, false]);
        },
      },
    ],
  });
});
