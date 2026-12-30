import type { GameSummary } from "@kaidan/core";

/**
 * 技の画面。names は「火の玉（満腹度 4）」「渾身の一撃（体力 4）」、lines は説明、usable は満腹度が足りて今使えるか（同じ並び）。
 * kinds は行ごとの技の種類
 */
export type SkillsView = {
  title: string;
  kinds: GameSummary["skills"][number]["kind"][];
  names: string[];
  lines: string[];
  usable: boolean[];
};

/** 技で払うものの名前 */
const PAYS = { fullness: "満腹度", hp: "体力" } as const;

/**
 * 覚えている技を、技の画面に出す形にする。見出しには職業と、技で払うもの（満腹度か体力）の今の値を出す
 */
export const transformSkills = (summary: GameSummary): SkillsView => ({
  title: summary.skills.some((k) => k.pays === "hp")
    ? `${summary.jobName}の技（体力 ${summary.hp}）`
    : `${summary.jobName}の技（満腹度 ${summary.fullness}）`,
  kinds: summary.skills.map((k) => k.kind),
  names: summary.skills.map((k) => `${k.name}（${PAYS[k.pays]} ${k.cost}）`),
  lines: summary.skills.map((k) => k.description),
  usable: summary.skills.map((k) => k.usable),
});
