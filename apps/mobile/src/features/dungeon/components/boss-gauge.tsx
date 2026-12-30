import type { FC } from "react";
import { GaugeRow } from "./gauge-row";

type Props = {
  /** ボスの体力。最大が 0（ボスのいない階）なら何も出さない */
  hp: number;
  maxHp: number;
};

/** 最下階のボスの体力のバー。残りは割合で出す */
export const BossGauge: FC<Props> = ({ hp, maxHp }) =>
  maxHp > 0 ? (
    <GaugeRow
      label="ボス"
      value={hp}
      max={maxHp}
      tone="danger"
      height={8}
      text={`${Math.ceil((hp / maxHp) * 100)}%`}
      textSize={12}
      textColor="#ff7a6a"
    />
  ) : null;
