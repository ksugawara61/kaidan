/**
 * ボスの大技。名前・溜める手数・強さは domain/boss の表に書く。
 * 工房の盾がどの大技を軽くするか（GearDef.guards）にも使うので、冒険と工房の両方が読める段に置く
 */
export type BossMove = "charge" | "sweep" | "breath" | "pounce" | "icicles";
