import type { FC } from "react";
import { GaugeRow } from "./gauge-row";

type Props = {
  /** ボスの体力。最大が 0（ボスのいない階）なら何も出さない */
  bossHp: number;
  bossMaxHp: number;
  /** 怒っていれば見出しを「怒り」にする */
  bossEnraged: boolean;
  /** 壊した部位の印（「角折れ」）。割合の前に出す。なければ空文字 */
  bossBroken: string;
};

/** 最下階のボスの体力のバー。残りは割合で出し、怒ると見出しが「怒り」になる。部位を壊すと割合の前に印が付く */
export const BossGauge: FC<Props> = ({
  bossHp: hp,
  bossMaxHp: maxHp,
  bossEnraged: enraged,
  bossBroken: broken,
}) =>
  maxHp > 0 ? (
    <GaugeRow
      label={enraged ? "怒り" : "ボス"}
      value={hp}
      max={maxHp}
      tone="danger"
      height={8}
      text={`${broken}${Math.ceil((hp / maxHp) * 100)}%`}
      textSize={12}
      textColor="#ff7a6a"
    />
  ) : null;
