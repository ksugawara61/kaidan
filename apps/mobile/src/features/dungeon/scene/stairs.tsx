import type { ComponentProps, FC } from "react";
import { AdditiveBlending, Color, type Texture } from "three";
import { TileBox } from "./tile-box";
import type { SceneView } from "./transform";

type Faces = ComponentProps<typeof TileBox>["faces"];

type Props = {
  /** 階段のマス */
  tile: SceneView["tiles"][number];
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

/**
 * 下り階段。床に四角い穴を開け、石の縁で囲み、奥から手前へ段を下ろす。
 * いちばん下の底は下の階の明かりのようにほのかに光り、遠くからでも見つけられる
 */
export const Stairs: FC<Props> = ({ tile, floor, maps, faces }) => {
  const c = tile.lit ? COLORS.lit : COLORS.remembered;
  const rimHeight = floor + 0.05 + DEPTH;
  const rimY = (floor + 0.05 - DEPTH) / 2;
  return (
    <group position={[tile.x, 0, tile.y]}>
      {RIMS.map(([x, z, w, d]) => (
        <mesh
          key={`${x}:${z}`}
          position={[x, rimY, z]}
          receiveShadow
          castShadow
        >
          <TileBox size={[w, rimHeight, d]} faces={faces.wall} />
          <meshStandardMaterial
            map={maps.color}
            normalMap={maps.normal}
            color={c.rim}
            roughness={0.95}
          />
        </mesh>
      ))}
      {STEPS.map((i) => {
        const top = floor - (i + 1) * RISE;
        const z = -INNER / 2 + (i + 0.5) * TREAD;
        return (
          <mesh key={i} position={[0, (top - DEPTH) / 2, z]} receiveShadow>
            <TileBox size={[INNER, top + DEPTH, TREAD]} faces={faces.stair} />
            <meshStandardMaterial
              map={maps.color}
              normalMap={maps.normal}
              color={new Color(c.step).multiplyScalar(1 - i * SHADE)}
              roughness={0.9}
            />
          </mesh>
        );
      })}
      <mesh
        position={[0, -DEPTH + 0.001, INNER / 2 - TREAD / 2]}
        rotation-x={-Math.PI / 2}
      >
        <planeGeometry args={[INNER, TREAD]} />
        <meshBasicMaterial color={c.glow} />
      </mesh>
      {/* 下の階から漏れる明かり。穴の上にうっすら重ねる */}
      <mesh position={[0, floor + 0.12, 0]}>
        <boxGeometry args={[INNER, 0.3, INNER]} />
        <meshBasicMaterial
          color={c.glow}
          transparent
          opacity={tile.lit ? 0.22 : 0.06}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};
