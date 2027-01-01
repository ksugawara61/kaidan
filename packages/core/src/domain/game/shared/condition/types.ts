/** 状態異常。名前・続くターン数は domain/condition に書く */
export type Condition = "sleep" | "confused" | "slow" | "fast" | "sealed";

/** かかっている状態異常と、残りのターン数 */
export type Conditions = Partial<Record<Condition, number>>;
