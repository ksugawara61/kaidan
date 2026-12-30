import type { FC } from "react";
import { GaugeRow } from "./gauge-row";

type Props = {
  /** ボスの体力。最大が 0（ボスのいない階）なら何も出さない */
  hp: number;
  maxHp: number;
  /** 怒っていれば見出しを「怒り」にする */
  enraged: boolean;
};

/** 最下階のボスの体力のバー。残りは割合で出し、怒ると見出しが「怒り」になる */
export const BossGauge: FC<Props> = ({ hp, maxHp, enraged }) =>
  maxHp > 0 ? (
    <GaugeRow
      label={enraged ? "怒り" : "ボス"}
      value={hp}
      max={maxHp}
      tone="danger"
      height={8}
      text={`${Math.ceil((hp / maxHp) * 100)}%`}
      textSize={12}
      textColor="#ff7a6a"
    />
  ) : null;
