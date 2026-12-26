import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { AdditiveBlending, DoubleSide, type Group, type Mesh } from "three";

export type Params = {
  /** 空振りした先のマス（x, y）と、振った向き（-1・0・1） */
  swing: { x: number; y: number; dx: number; dy: number };
  /** カメラの見下ろす角度。弧をこの角度だけ後ろに倒してカメラに向ける */
  pitch: number;
  /** 床の上面の高さ */
  floor: number;
};

/** 弧が出ている長さ（秒） */
const DURATION = 0.34;
/** 弧を振り抜くまでの長さ（全体に対する割合） */
const SWEEP = 0.45;
/** 弧の半径（内・外、マス）と、弧の長さ（ラジアン） */
const ARC = { inner: 0.5, outer: 0.66, length: 1.5 };
/** 振り始めから振り終わりまでに弧が回る角度（ラジアン） */
const TURN = 1.3;
/** 弧の高さ（床から）と、振った向きへずらす量（マス） */
const HEIGHT = 0.42;
const REACH = 0.25;
/** 壁より手前に重ねる描き順。キャラクター（2〜）より後に描く */
const LAYER = 6;
/** 後ろに残る薄い弧の数と、1 つごとの遅れ（ラジアン）・薄さ */
const TRAILS = [
  { lag: 0, opacity: 0.95 },
  { lag: 0.35, opacity: 0.45 },
  { lag: 0.7, opacity: 0.2 },
];

/** 弧を振った向きへ振り抜き、すぐに薄れさせて消す */
export const useService = ({ swing, floor }: Params) => {
  const group = useRef<Group>(null);
  const arcs = useRef<(Mesh | null)[]>([]);
  const born = useRef<number | undefined>(undefined);
  // 画面の上で振った向き（右が 0、上が正）。マップの y は下が正なので逆にする
  const aim = Math.atan2(-swing.dy, swing.dx);
  useFrame((state) => {
    born.current ??= state.clock.elapsedTime;
    const t = (state.clock.elapsedTime - born.current) / DURATION;
    if (t < 1) state.invalidate();
    if (group.current) group.current.visible = t < 1;
    const sweep = Math.min(1, t / SWEEP);
    const fade = t < SWEEP ? 1 : Math.max(0, (1 - t) / (1 - SWEEP));
    arcs.current.forEach((arc, i) => {
      const trail = TRAILS[i];
      if (!arc || !trail) return;
      // 振った向きを挟んで、片側からもう片側へ振り抜く
      arc.rotation.z =
        aim - ARC.length / 2 + TURN / 2 - (sweep * TURN - trail.lag * sweep);
      const material = arc.material as { opacity: number };
      material.opacity = trail.opacity * fade * Math.min(1, sweep * 3);
    });
  });

  return {
    group,
    position: [
      swing.x - swing.dx * (1 - REACH),
      floor + HEIGHT,
      swing.y - swing.dy * (1 - REACH),
    ] as [number, number, number],
    trails: TRAILS,
    ring: [ARC.inner, ARC.outer, 20, 1, 0, ARC.length] as [
      number,
      number,
      number,
      number,
      number,
      number,
    ],
    layer: LAYER,
    blending: AdditiveBlending,
    side: DoubleSide,
    /** i 番目の弧の mesh を、毎フレーム動かせるように覚えておく */
    handleArc: (i: number) => (m: Mesh | null) => {
      arcs.current[i] = m;
    },
  };
};
