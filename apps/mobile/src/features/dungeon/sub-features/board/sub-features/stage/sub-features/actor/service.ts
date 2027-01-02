import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "react-native-reanimated";
import type { Group } from "three";
import type { Params as BodyParams } from "./sub-features/body/service";

export type Params = {
  /** 敵かプレイヤー。facing はプレイヤーだけが持つ、足元に置く向きの印の角度 */
  actor: BodyParams["actor"] & {
    key: string;
    x: number;
    facing?: number | undefined;
  };
  /** この手の演出。攻撃した側の踏み込み（lunges）と、被弾したキャラクター（hits） */
  effects: {
    lunges: { actor: string; dx: number; dy: number }[];
    hits: { key: string }[];
  };
  /** 絵の並んだ画像（プレイヤー・敵・床の物・数字）。UV の sheet で引く */
  sheets: BodyParams["sheets"];
  /** カメラの見下ろす角度。板をこの角度だけ後ろに倒してカメラに向ける */
  pitch: number;
  /** 床の上面の高さ */
  floor: number;
  /** ボス階の登場シーンでボスが吠えている。攻撃のコマを繰り返す */
  roar?: boolean;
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
 * 吠えるときの攻撃のコマ。1 秒に beat 回、振りかぶりと振り下ろしを繰り返す。
 * 視差効果を減らす設定なら、振り下ろしのコマ（hold の進み具合）で止める
 */
const ROAR = { beat: 3, hold: 0.6 };

/**
 * マスの位置へ補間しながら進め、攻撃では相手のほうへ踏み込ませ、被弾すると点滅させる。登場シーンのボスは吠えさせる。
 * 動き（motion）は毎フレーム書き込み、Body・Figure が読んで跳ね・コマを選ぶ
 */
export const useService = ({ actor, effects, floor, roar }: Params) => {
  const still = useReducedMotion();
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
    if (roar) m.lunge = still ? ROAR.hold : (now * ROAR.beat) % 1;
    const lunge = lt < 1 ? Math.sin(lt * Math.PI) * LUNGE.depth : 0;
    group.current?.position.set(m.x + m.dx * lunge, floor, m.z + m.dz * lunge);
    const flashing = now - m.flashAt < FLASH;
    // 動き終わるまで次のフレームを頼む
    if (remaining > 0.001 || lt < 1 || flashing) state.invalidate();
  }, -1);

  return { group, motion };
};
