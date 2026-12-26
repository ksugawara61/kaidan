import { overlaps } from "../../domain/box/box.ts";
import type {
  GameState,
  Input,
  Koban,
  Player,
  Stage,
  Status,
} from "../../domain/state/types.ts";
import { TUNING } from "../../domain/tuning/tuning.ts";
import { strike, touch } from "../combat/combat.ts";
import { stepEnemy } from "../enemy/enemy.ts";
import { act, slashBox } from "../player/actions.ts";
import { movePlayer } from "../player/move.ts";
import { stepProjectiles } from "../projectile/projectile.ts";

const collect = (player: Player, kobans: readonly Koban[]) => {
  const next = kobans.map((k) =>
    !k.taken && overlaps(player, k) ? { ...k, taken: true } : k,
  );
  const taken = next.filter((k, i) => k.taken && !kobans[i]?.taken).length;
  return { kobans: next, taken };
};

/** 体力がなくなるか穴に落ちたら負け、ゴールに触れたら面クリア */
const judge = (stage: Stage, state: GameState): Status => {
  const { player } = state;
  const bottom = stage.map.height * stage.map.tileSize;
  if (player.hp <= 0 || player.y > bottom) return "lost";
  return overlaps(player, state.goal) ? "cleared" : "playing";
};

/**
 * 1 フレーム（1/60 秒）進める。主人公の攻撃 → 移動 → 敵 → 手裏剣 → 当たり判定 → 小判 → 勝ち負けの順。
 * 決着がついたあとはフレームを数えるだけ
 */
export const step = (
  stage: Stage,
  state: GameState,
  input: Input,
): GameState => {
  const frame = state.frame + 1;
  if (state.status !== "playing") return { ...state, frame };
  const { map } = stage;
  const acted = act(state.player, input, state.previousInput, {
    flying: state.projectiles.length,
    nextId: state.nextId,
  });
  const moved = movePlayer(map, acted.player, input, state.previousInput);
  const thrown = acted.thrown ? [acted.thrown] : [];
  const hits = strike(
    state.enemies.map((e) => stepEnemy(map, e)),
    {
      slash: slashBox(moved),
      projectiles: [...stepProjectiles(map, state.projectiles), ...thrown],
    },
  );
  const enemies = hits.enemies.filter((e) => e.hp > 0 || e.defeated > 0);
  const player = touch(moved, enemies);
  const { kobans, taken } = collect(player, state.kobans);
  const next: GameState = {
    ...state,
    frame,
    player,
    enemies,
    projectiles: hits.projectiles,
    kobans,
    score:
      state.score +
      taken * TUNING.kobanScore +
      hits.defeated * TUNING.enemyScore,
    nextId: state.nextId + thrown.length,
    previousInput: input,
  };
  return { ...next, status: judge(stage, next) };
};
