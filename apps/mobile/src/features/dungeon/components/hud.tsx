import type { FC } from "react";
import { StyleSheet, View } from "react-native";
import { BossGauge } from "./boss-gauge";
import { Frame } from "./frame";
import { GameText } from "./game-text";
import { GaugeRow } from "./gauge-row";
import { HudStats } from "./hud-stats";

type Props = {
  depth: number;
  goalDepth: number;
  hp: number;
  maxHp: number;
  level: number;
  /** 今のレベルになってからためた経験値 */
  xp: number;
  /** 次のレベルに上がるのに要る経験値 */
  nextXp: number;
  atk: number;
  def: number;
  /** 武器・盾の傷みの残り（0〜1）と色。下がりきった（spent）ら数も赤くする */
  atkWear: number;
  atkTone: "good" | "warn" | "danger";
  atkSpent: boolean;
  defWear: number;
  defTone: "good" | "warn" | "danger";
  defSpent: boolean;
  fullness: number;
  maxFullness: number;
  /** 持っているお金（ゴールド） */
  gold: number;
  /** 最下階のボスの体力。ボスがいなければ最大が 0 で、バーを出さない */
  bossHp: number;
  bossMaxHp: number;
  /** ボスが怒っている */
  bossEnraged: boolean;
  /** 壊したボスの部位の印（「角折れ」）。なければ空文字 */
  bossBroken: string;
};

const WHITE = "#f4f1e6";
const DIM = "#b9b6c8";

/**
 * 画面の上のステータス。RPG のウィンドウ風の枠に、階・レベル・攻防（横に武器・盾の傷みの小さなバー）・お金と、
 * 体力・満腹度・経験値のバーを並べる。体力のバーは半分以下で黄、4 分の 1 以下で赤になる。最下階ではボスの体力のバーも出す。
 * ログは盤面に重ねる（LogOverlay）
 */
export const Hud: FC<Props> = (p) => (
  <View style={styles.root}>
    <Frame translucent={false}>
      <View style={styles.row}>
        <GameText size={16} color={WHITE}>
          地下 {p.depth}
          <GameText size={12} color={DIM}>
            {` / ${p.goalDepth} 階`}
          </GameText>
        </GameText>
        <GameText size={16} color={WHITE}>
          Lv {p.level}
        </GameText>
        <HudStats {...p} />
        <GameText size={16} color="#f2c94c">
          {p.gold} G
        </GameText>
      </View>
      <GaugeRow
        label="HP"
        value={p.hp}
        max={p.maxHp}
        tone={
          p.hp * 2 > p.maxHp ? "good" : p.hp * 4 > p.maxHp ? "warn" : "danger"
        }
        height={12}
        text={`${p.hp}/${p.maxHp}`}
        textSize={16}
        textColor={WHITE}
      />
      <GaugeRow
        label="満腹"
        value={p.fullness}
        max={p.maxFullness}
        tone="food"
        height={8}
        text={`${Math.round((p.fullness / p.maxFullness) * 100)}%`}
        textSize={12}
        textColor={p.fullness === 0 ? "#ff7a6a" : WHITE}
      />
      <GaugeRow
        label="EXP"
        value={p.xp}
        max={p.nextXp}
        tone="xp"
        height={6}
        text={`${p.xp}/${p.nextXp}`}
        textSize={12}
        textColor={DIM}
      />
      <BossGauge {...p} />
    </Frame>
  </View>
);

const styles = StyleSheet.create({
  root: { paddingHorizontal: 8, paddingTop: 6 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 20,
  },
});
