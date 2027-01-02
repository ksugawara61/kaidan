/** ダンジョン。冒険を始めるときに選ぶ。深さと最下階のボスは domain/dungeon の表に書く */
export type Dungeon = "shallow" | "moss" | "frost" | "deep";

/** ダンジョンの級。選ぶ画面はこの順に見出しを立てて並べる */
export type DungeonTier = "beginner" | "intermediate" | "advanced";
