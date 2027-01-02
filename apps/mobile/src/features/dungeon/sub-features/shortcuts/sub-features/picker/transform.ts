import type { GameSummary, Shortcut, SkillKind, StaffLook } from "@kaidan/core";

/** 技で払うものの名前 */
const PAYS = { fullness: "満腹度", hp: "体力" } as const;

/**
 * 登録の一覧。持っている矢・持っている杖（持ち物の順）・覚えた技の順。shortcuts は行ごとに枠へ入れる中身、
 * hint は並ぶ物がないときの案内（あれば空）
 */
export type ShortcutChoicesView = {
  shortcuts: Shortcut[];
  icons: ("shot-arrow" | StaffLook | SkillKind)[];
  names: string[];
  notes: string[];
  hint: string;
};

/** 登録の一覧に、持っている矢・杖と覚えた技を並べる。矢・杖は見つけてから並ぶ */
export const transformShortcutChoices = (
  summary: GameSummary,
): ShortcutChoicesView => {
  const arrows = summary.arrows
    .filter((a) => a.count > 0)
    .map((a) => ({
      shortcut: { type: "arrow", kind: a.kind } as Shortcut,
      icon: "shot-arrow" as const,
      name: a.name,
      note: `残り ${a.count} 本`,
    }));
  const staffs = summary.staffs.map((s) => ({
    shortcut: {
      type: "staff",
      appearance: s.appearance,
      look: s.look,
      run: summary.seed,
    } as Shortcut,
    icon: s.look,
    name: s.name,
    // 何本か持っていれば本数も添える
    note: [
      s.held > 1 ? `${s.held} 本` : "",
      s.charges === undefined
        ? "残りの回数は振るまで分からない"
        : `残り ${s.charges} 回`,
    ]
      .filter((t) => t !== "")
      .join("・"),
  }));
  const skills = summary.skills.map((k) => ({
    shortcut: { type: "skill", skill: k.kind } as Shortcut,
    icon: k.kind,
    name: k.name,
    note: `${PAYS[k.pays]} ${k.cost}・${k.description}`,
  }));
  const rows = [...arrows, ...staffs, ...skills];
  return {
    shortcuts: rows.map((r) => r.shortcut),
    icons: rows.map((r) => r.icon),
    names: rows.map((r) => r.name),
    notes: rows.map((r) => r.note),
    hint: rows.length === 0 ? "矢や杖を見つけると、ここから登録できる。" : "",
  };
};
