import type { Pos } from "../../../../shared/grid/types.ts";

/** 罠の種類。名前と効き目は domain/trap と trap/rules に書く */
export type TrapKind = "pit" | "poison" | "warp" | "hunger" | "rust" | "sleep";

/** 床に仕掛けられた罠。found になるまでプレイヤーには見えない */
export type Trap = {
  readonly pos: Pos;
  readonly kind: TrapKind;
  readonly found: boolean;
};
