import { NO_INPUT } from "../../domain/input/input.ts";
import type {
  Enemy,
  GameState,
  Koban,
  Player,
  Spawn,
  Stage,
} from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";

/** 大きさ（px）。置き場所は足元の中央なので、そこから左上を求める */
const SIZE = {
  player: { w: 12, h: 24 },
  tanuki: { w: 16, h: 14 },
  koban: { w: 10, h: 12 },
  goal: { w: 32, h: 48 },
} as const;

const place = (spawn: Spawn) => {
  const { w, h } = SIZE[spawn.kind];
  return { x: spawn.x - w / 2, y: spawn.y - h, w, h };
};

const player = (spawn: Spawn): Player => ({
  ...place(spawn),
  vx: 0,
  vy: 0,
  onGround: false,
  facing: 1,
  hp: TUNING.playerHp,
  invincible: 0,
  coyote: 0,
  jumpBuffer: 0,
  slash: 0,
  throwCooldown: 0,
  throwPose: 0,
});

const enemy = (spawn: Spawn, id: number): Enemy => ({
  ...place(spawn),
  id,
  kind: "tanuki",
  vx: 0,
  vy: 0,
  onGround: false,
  facing: -1,
  hp: TUNING.enemyHp,
  hurt: 0,
  defeated: 0,
});

const koban = (spawn: Spawn, id: number): Koban => ({
  ...place(spawn),
  id,
  taken: false,
});

/** 面の置き物から、始めの状態を作る。主人公とゴールがない面は作れない */
export const newGame = (stage: Stage): GameState => {
  const start = stage.spawns.find((s) => s.kind === "player");
  const goal = stage.spawns.find((s) => s.kind === "goal");
  if (!start || !goal) throw new Error("面に player と goal を置いてください");
  const of = (kind: Spawn["kind"]) =>
    stage.spawns.flatMap((s, id) => (s.kind === kind ? [{ s, id }] : []));
  return {
    frame: 0,
    status: "playing",
    player: player(start),
    enemies: of("tanuki").map(({ s, id }) => enemy(s, id)),
    projectiles: [],
    kobans: of("koban").map(({ s, id }) => koban(s, id)),
    goal: place(goal),
    score: 0,
    nextId: stage.spawns.length,
    previousInput: NO_INPUT,
  };
};
