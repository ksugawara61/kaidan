import { Canvas } from "@react-three/fiber";
import { type FC, Suspense } from "react";
import { WorkBadge } from "../../components/work-badge";
import { type Params as Props, useService } from "./service";
import { Lens } from "./sub-features/lens";
import { Stage } from "./sub-features/stage";

/**
 * HD-2D 風の盤面（three.js）。マスを箱で並べ、キャラクターはドット絵の板をカメラに向けて立てる。
 * 画像を読み終えるまでは空の画面にする。研いでいる途中は、何手目かをプレイヤーの頭の上に重ねる
 */
export const Board: FC<Props> = (props) => {
  const s = useService(props);

  return (
    <>
      <Canvas
        shadows
        // 止まっているあいだは描かない（電池を使わない）。動くものは useFrame で次のフレームを頼む
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: 32, near: 0.1, far: 60 }}
        style={s.style}
      >
        <color attach="background" args={["#07060c"]} />
        <Suspense fallback={null}>
          <Stage {...s.game} textures={s.textures} />
          <Lens />
        </Suspense>
      </Canvas>
      {s.sharpen && <WorkBadge text={s.sharpen} />}
    </>
  );
};
