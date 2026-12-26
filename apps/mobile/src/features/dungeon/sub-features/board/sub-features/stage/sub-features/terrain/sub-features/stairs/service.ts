import { AdditiveBlending, Color, type Texture } from "three";

/** 質感の画像の中の 1 面の範囲（UV、0〜1。v は画像の下が 0） */
type Face = { u: number; v: number; size: number };
/** 上面と側面に貼る、質感の画像の範囲 */
type Faces = { top: Face; side: Face };

export type Params = {
  /** 階段のマス。lit は今見えているか */
  tile: { x: number; y: number; lit: boolean };
  /** 床の上面の高さ。階段の穴の縁をここにそろえる */
  floor: number;
  /** 石の質感の画像（色と凹凸）と、床・壁に貼る範囲。縁は壁の石、段は目地のない砂岩 */
  maps: { color: Texture; normal: Texture };
  faces: { wall: Faces; stair: Faces };
};

/** 穴の底の深さ（マス）。段はここまで下りる */
const DEPTH = 0.5;
/** 縁の石の幅（マス） */
const RIM = 0.12;
/** 段の数。奥から手前（カメラの側）へ 1 段ずつ下りるので、段の蹴込みがカメラに向く */
const STEPS = [0, 1, 2, 3];
const INNER = 1 - RIM * 2;
const TREAD = INNER / (STEPS.length + 1);
const RISE = DEPTH / (STEPS.length + 1);

/** 穴を囲む縁の石。x・z はマスの中心からの位置、w・d は横と奥行き */
const RIMS: readonly (readonly [x: number, z: number, w: number, d: number])[] =
  [
    [0, 0.5 - RIM / 2, 1, RIM],
    [0, -0.5 + RIM / 2, 1, RIM],
    [0.5 - RIM / 2, 0, RIM, INNER],
    [-0.5 + RIM / 2, 0, RIM, INNER],
  ];

/** 見えているときと、探索済みで今は見えていないときの色。縁と段は石の質感の画像に掛け合わせる */
const COLORS = {
  lit: { rim: "#f2e6d6", step: "#fff0da", glow: "#ffb850" },
  remembered: { rim: "#3a3430", step: "#3a352f", glow: "#4a3414" },
};
/** 奥の段ほど暗くして、穴の深さを見せる */
const SHADE = 0.22;

/** 縁の石・段・底の明かりの位置と大きさと色を決める */
export const useService = ({ tile, floor }: Params) => {
  const c = tile.lit ? COLORS.lit : COLORS.remembered;
  const rimHeight = floor + 0.05 + DEPTH;
  const rimY = (floor + 0.05 - DEPTH) / 2;

  return {
    colors: c,
    rims: RIMS.map(([x, z, w, d]) => ({
      key: `${x}:${z}`,
      position: [x, rimY, z] as const,
      size: [w, rimHeight, d] as const,
    })),
    steps: STEPS.map((i) => {
      const top = floor - (i + 1) * RISE;
      const z = -INNER / 2 + (i + 0.5) * TREAD;
      return {
        key: i,
        position: [0, (top - DEPTH) / 2, z] as const,
        size: [INNER, top + DEPTH, TREAD] as const,
        color: new Color(c.step).multiplyScalar(1 - i * SHADE),
      };
    }),
    bottom: {
      position: [0, -DEPTH + 0.001, INNER / 2 - TREAD / 2] as const,
      args: [INNER, TREAD] as const,
    },
    leak: {
      position: [0, floor + 0.12, 0] as const,
      args: [INNER, 0.3, INNER] as const,
      opacity: tile.lit ? 0.22 : 0.06,
      blending: AdditiveBlending,
    },
  };
};
