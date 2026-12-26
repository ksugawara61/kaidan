import { useFrame, useThree } from "@react-three/fiber";
import { type FC, useEffect, useRef } from "react";
import type { Group, Texture } from "three";
import type { EffectsView } from "./effects";
import { Sprite } from "./sprite";
import type { SceneView } from "./transform";

type Props = {
  actor: SceneView["actors"][number];
  effects: EffectsView;
  sprites: Texture;
  /** カメラの見下ろす角度。板をこの角度だけ後ろに倒してカメラに向ける */
  pitch: number;
  /** 床の上面の高さ */
  floor: number;
};

/** 1 マス進むのにかかるおおよその時間を決める追従の速さ */
const FOLLOW = 14;
/** 1 マス進むあいだに跳ねる高さ */
const HOP = 0.18;
/** 攻撃の踏み込みの長さ（秒）と深さ（マス） */
const LUNGE = { duration: 0.22, depth: 0.38 };
/** 踏み込み・点滅をまだしていない状態（始まった時刻を十分前にしておく） */
const IDLE = { lungeAt: -9, flashAt: -9, dx: 0, dz: 0 };
/** 被弾したときに点滅する長さ（秒） */
const FLASH = 0.3;

/**
 * 敵やプレイヤーの板。マスの位置へ補間しながら跳ねて進み、攻撃では相手のほうへ踏み込み、被弾すると点滅する。
 * 足元には丸い影を落とす
 */
export const Actor: FC<Props> = ({ actor, effects, sprites, pitch, floor }) => {
  const group = useRef<Group>(null);
  const body = useRef<Group>(null);
  const clock = useThree((s) => s.clock);
  const invalidate = useThree((s) => s.invalidate);
  const motion = useRef({ ...IDLE, x: actor.x, z: actor.y });
  useEffect(() => {
    const m = motion.current;
    const lunge = effects.lunges.find((l) => l.actor === actor.key);
    if (lunge)
      Object.assign(m, {
        lungeAt: clock.elapsedTime,
        dx: lunge.dx,
        dz: lunge.dy,
      });
    if (effects.hits.some((h) => h.key === actor.key))
      m.flashAt = clock.elapsedTime;
    invalidate();
  }, [effects, actor.key, clock, invalidate]);
  useFrame((state, delta) => {
    const m = motion.current;
    const k = 1 - Math.exp(-delta * FOLLOW);
    m.x += (actor.x - m.x) * k;
    m.z += (actor.y - m.z) * k;
    const remaining = Math.min(1, Math.hypot(actor.x - m.x, actor.y - m.z));
    const now = state.clock.elapsedTime;
    const lt = (now - m.lungeAt) / LUNGE.duration;
    const lunge = lt < 1 ? Math.sin(lt * Math.PI) * LUNGE.depth : 0;
    group.current?.position.set(m.x + m.dx * lunge, floor, m.z + m.dz * lunge);
    const flashing = now - m.flashAt < FLASH;
    if (body.current) {
      body.current.position.y = Math.sin(remaining * Math.PI) * HOP;
      body.current.visible = !flashing || Math.floor(now * 30) % 2 === 0;
    }
    // 動き終わるまで次のフレームを頼む
    if (remaining > 0.001 || lt < 1 || flashing) state.invalidate();
  });
  return (
    <group ref={group} position={[actor.x, floor, actor.y]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005}>
        <circleGeometry args={[0.3, 16]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </mesh>
      <group ref={body}>
        <group rotation-x={-pitch}>
          <Sprite
            texture={sprites}
            uv={actor.uv}
            size={0.9}
            color={actor.tint}
          />
        </group>
      </group>
    </group>
  );
};
