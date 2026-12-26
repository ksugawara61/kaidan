import {
  Canvas,
  Group,
  LinearGradient,
  Path,
  Rect,
  vec,
} from "@shopify/react-native-skia";
import type { FC } from "react";
import { StyleSheet } from "react-native";
import { SpriteLayer } from "../../components/sprite-layer";
import { type Params as Props, useService } from "./service";
import { Terrain } from "./sub-features/terrain";

/**
 * 面を Skia で描く。夕焼けの空 → 遠くの山 → 町並み → 飾りと地形 → 鳥居 → 小判 → 敵 → 主人公 → 手裏剣 → 刀の軌跡の順に重ねる。
 * 全体を scale 倍し、カメラの分だけ左へずらす
 */
export const Scene: FC<Props> = (props) => {
  const { view, images } = useService(props);

  return (
    <Canvas style={styles.canvas}>
      <Group transform={[{ translateY: view.top }, { scale: view.scale }]}>
        <Rect x={0} y={0} width={view.width} height={view.height}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, view.height)}
            colors={["#3a2a5a", "#c86a6a", "#f0a070"]}
          />
        </Rect>
        <Group transform={[{ translateX: -view.camera }]}>
          <Terrain
            stage={props.stage}
            camera={view.camera}
            width={view.width}
            images={images}
          />
          <SpriteLayer image={images.torii} sprites={view.torii} />
          <SpriteLayer image={images.items} sprites={view.kobans} />
          <SpriteLayer image={images.tanuki} sprites={view.enemies} />
          <SpriteLayer image={images.hero} sprites={view.hero} />
          <SpriteLayer image={images.items} sprites={view.shuriken} />
          <Path path={view.slash} color="#fff6e0" opacity={0.85} />
        </Group>
      </Group>
    </Canvas>
  );
};

const styles = StyleSheet.create({ canvas: { flex: 1 } });
