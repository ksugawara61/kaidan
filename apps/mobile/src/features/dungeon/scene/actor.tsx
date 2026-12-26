import { useFrame, useThree } from "@react-three/fiber";
import { type FC, useEffect, useRef } from "react";
import type { Group, Texture } from "three";
import { Body } from "./body";
import type { EffectsView } from "./effects";
import { Footing } from "./footing";
import type { SceneView } from "./transform";

type Props = {
  actor: SceneView["actors"][number];
  effects: EffectsView;
  sprites: Texture;
  /** プレイヤーの絵（actor.frames があればこちらで描く） */
  hero: Texture;
  /** カメラの見下ろす角度。板をこの角度だけ後ろに倒してカメラに向ける */
  pitch: number;
  /** 床の上面の高さ */
  floor: number;
};

/** 1 マス進むのにかかるおおよその時間を決める追従の速さ */
const FOLLOW = 14;
/** 攻撃の踏み込みの長さ（秒）と深さ（マス） */
const LUNGE = { duration: 0.22, depth: 0.38 };
/** 踏み込み・点滅をまだしていない状態（始まった時刻を十分前にしておく） */
const IDLE = {
  lungeAt: -9,
  flashAt: -9,
  dx: 0,
  dz: 0,
  walked: 0,
  remaining: 0,
  lunge: 1,
};
/** 被弾したときに点滅する長さ（秒） */
const FLASH = 0.3;
/**
 * 敵やプレイヤーの板。マスの位置へ補間しながら跳ねて進み、攻撃では相手のほうへ踏み込み、被弾すると点滅する。
 * 足元には丸い影を落とし、プレイヤーなら向きの印を置く
 */
export const Actor: FC<Props> = ({
  actor,
  effects,
  sprites,
  hero,
  pitch,
  floor,
}) => {
  const group = useRef<Group>(null);
  const clock = useThree((s) => s.clock);
  const invalidate = useThree((s) => s.invalidate);
  const motion = useRef({ ...IDLE, x: actor.x, z: actor.y });
  useEffect(() => {
    const m = motion.current;
    // 止まっているあいだは描かないので clock.elapsedTime は最後に描いた時刻のまま。
    // 今の時刻に進めて、踏み込み・点滅を今から始め、次のフレームで一気に動き終えないようにする
    const now = clock.getElapsedTime();
    const lunge = effects.lunges.find((l) => l.actor === actor.key);
    if (lunge)
      Object.assign(m, {
        lungeAt: now,
        dx: lunge.dx,
        dz: lunge.dy,
      });
    if (effects.hits.some((h) => h.key === actor.key)) m.flashAt = now;
    invalidate();
  }, [effects, actor.key, clock, invalidate]);
  // Body・Figure がこのフレームの動きで跳ね・コマを選べるよう、先に動かす
  useFrame((state, delta) => {
    const m = motion.current;
    const k = 1 - Math.exp(-delta * FOLLOW);
    const before = Math.hypot(actor.x - m.x, actor.y - m.z);
    m.x += (actor.x - m.x) * k;
    m.z += (actor.y - m.z) * k;
    const remaining = Math.min(1, Math.hypot(actor.x - m.x, actor.y - m.z));
    Object.assign(m, { walked: m.walked + before * k, remaining });
    const now = state.clock.elapsedTime;
    const lt = (now - m.lungeAt) / LUNGE.duration;
    m.lunge = lt;
    const lunge = lt < 1 ? Math.sin(lt * Math.PI) * LUNGE.depth : 0;
    group.current?.position.set(m.x + m.dx * lunge, floor, m.z + m.dz * lunge);
    const flashing = now - m.flashAt < FLASH;
    // 動き終わるまで次のフレームを頼む
    if (remaining > 0.001 || lt < 1 || flashing) state.invalidate();
  }, -1);
  return (
    <group ref={group} position={[actor.x, floor, actor.y]}>
      <Footing facing={actor.facing} />
      <Body
        actor={actor}
        sprites={sprites}
        hero={hero}
        motion={motion}
        pitch={pitch}
      />
    </group>
  );
};
