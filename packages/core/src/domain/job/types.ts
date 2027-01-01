/** 職業。冒険を始めるときに選び、途中では変えない。能力と技は domain/job の表に書く */
export type Job = "swordsman" | "warrior" | "mage" | "priest";

/** 職業の技。満腹度か体力を使う。名前・覚えるレベル・払うものは domain/job の表に書く */
export type SkillKind =
  | "fireball"
  | "gust"
  | "lull"
  | "thunder"
  | "pray"
  | "smash"
  | "sweep"
  | "roar";
