import type {
  Action,
  GameSummary,
  ItemKind,
  Shortcut,
  StaffLook,
  SkillKind,
} from "@kaidan/core";

/** 攻撃のボタンの上に並べる枠の数 */
const SLOT_COUNT = 3;

/** 技で払うものの名前 */
const PAYS = { fullness: "満腹度", hp: "体力" } as const;

/**
 * ショートカットの 3 枠（左から）。icon は絵、badge は右下の数字（矢は残りの本数、杖は残りの回数、技は払う量）、pays は数字の色、
 * usable は今使えるか、label は読み上げ。opens は押すと登録の一覧を開くか（空の枠か編集中）、
 * actions は押したときの行動（使えない・空の枠と、編集中は undefined）
 */
export type ShortcutsView = {
  icons: ("plus" | "shot-arrow" | StaffLook | SkillKind)[];
  badges: string[];
  pays: ("arrow" | "staff" | "fullness" | "hp" | "none")[];
  usable: boolean[];
  empty: boolean[];
  labels: string[];
  opens: boolean[];
  actions: (Action | undefined)[];
};

/** 1 枠を画面に出す形（ShortcutsView の 1 列） */
export type ShortcutSlotView = {
  icon: ShortcutsView["icons"][number];
  badge: string;
  pays: ShortcutsView["pays"][number];
  usable: boolean;
  label: string;
  action: Action | undefined;
};

/** 空の枠 */
const EMPTY: ShortcutSlotView = {
  icon: "plus",
  badge: "",
  pays: "none",
  usable: true,
  label: "ショートカットを登録する",
  action: undefined,
};

/** 矢の枠。持っていなくても枠は残り、0 本と出して押せなくする */
export const transformArrowSlot = (
  summary: GameSummary,
  kind: ItemKind,
): ShortcutSlotView => {
  const arrow = summary.arrows.find((a) => a.kind === kind);
  if (!arrow)
    return { ...EMPTY, icon: "shot-arrow", usable: false, label: "矢" };
  const { name, count, item } = arrow;
  const usable = arrow.usable && summary.status === "playing";
  return {
    icon: "shot-arrow",
    badge: `${count}`,
    pays: "arrow",
    usable,
    label: `${name}を撃つ（残り ${count} 本）`,
    action: usable && item !== undefined ? { type: "use", item } : undefined,
  };
};

/**
 * 杖の枠。見た目で覚えているので、種類が分からない間は見た目の名前と「?」を出し、振って分かれば種類の名前と回数になる。
 * 使い切った・手放した・払っていない杖は暗くし、押しても振らない（手番を使わない）
 */
export const transformStaffSlot = (
  summary: GameSummary,
  /** 枠に覚えている見た目の名前と絵 */
  options: { appearance: string; look: "violet-staff" | "crooked-staff" },
): ShortcutSlotView => {
  const { appearance, look } = options;
  const staff = summary.staffs.find((s) => s.appearance === appearance);
  if (!staff)
    return {
      icon: look,
      badge: "",
      pays: "staff",
      usable: false,
      label: `${appearance}（持っていない）`,
      action: undefined,
    };
  const { name, charges, item } = staff;
  const usable = staff.usable && summary.status === "playing";
  return {
    icon: staff.look,
    badge: charges === undefined ? "?" : `${charges}`,
    pays: "staff",
    usable,
    label:
      charges === undefined
        ? `${name}を振る（残りの回数は分からない）`
        : `${name}を振る（残り ${charges} 回）`,
    action: usable && item !== undefined ? { type: "use", item } : undefined,
  };
};

/** 技の枠。まだ覚えていない技（次の冒険で Lv 1 から始めたときなど）は暗く出す */
export const transformSkillSlot = (
  summary: GameSummary,
  skill: SkillKind,
): ShortcutSlotView => {
  const known = summary.skills.find((k) => k.kind === skill);
  if (!known)
    return {
      ...EMPTY,
      icon: skill,
      usable: false,
      label: "まだ覚えていない技",
    };
  const usable = known.usable && summary.status === "playing";
  return {
    icon: skill,
    badge: `${known.cost}`,
    pays: known.pays,
    usable,
    label: `${known.name}（${PAYS[known.pays]} ${known.cost}）`,
    action: usable ? { type: "skill", skill } : undefined,
  };
};

/** 保存した枠の中身を、今の状態（矢の残り・技の払う量）に合わせて 3 枠に並べる */
export const transformShortcuts = (
  summary: GameSummary,
  /** 枠の中身（左から）。空の枠は undefined */
  slots: readonly (Shortcut | undefined)[],
  /** editing は編集中（押すと使わずに登録の一覧を開く） */
  options: { editing: boolean } = { editing: false },
): ShortcutsView => {
  const views = Array.from({ length: SLOT_COUNT }, (_, i): ShortcutSlotView => {
    const slot = slots[i];
    if (!slot) return EMPTY;
    if (slot.type === "staff") return transformStaffSlot(summary, slot);
    return slot.type === "arrow"
      ? transformArrowSlot(summary, slot.kind)
      : transformSkillSlot(summary, slot.skill);
  });
  return {
    icons: views.map((v) => v.icon),
    badges: views.map((v) => v.badge),
    pays: views.map((v) => v.pays),
    usable: views.map((v) => v.usable),
    empty: views.map((_, i) => !slots[i]),
    labels: views.map((v) => v.label),
    opens: views.map((_, i) => options.editing || !slots[i]),
    actions: views.map((v) => (options.editing ? undefined : v.action)),
  };
};

/** 枠に入れ替えたあとの並び（空の枠は undefined） */
export type SlotsView = (Shortcut | undefined)[];

/**
 * 保存した枠のうち、ほかの冒険（シードの違う冒険）で登録した杖の枠を空にした並び。
 * 杖の見た目は冒険ごとに入れ替わるので、次の冒険に残すと枠から正体が分かってしまう。「続きから」は同じシードなので残る
 */
export const transformLiveSlots = (
  slots: readonly (Shortcut | undefined)[],
  /** 今の冒険のシード */
  options: { seed: number },
): SlotsView =>
  slots.map((slot) =>
    slot?.type === "staff" && slot.run !== options.seed ? undefined : slot,
  );

/**
 * index 番目の枠に shortcut を入れた（undefined なら空にした）並びを返す。
 * 同じ物がほかの枠にあればそちらは空にし、同じ物が 2 枠に並ばないようにする
 */
export const transformAssign = (
  slots: readonly (Shortcut | undefined)[],
  shortcut: Shortcut | undefined,
  options: { index: number },
): SlotsView => {
  const key = JSON.stringify(shortcut);
  return Array.from({ length: SLOT_COUNT }, (_, i) => {
    if (i === options.index) return shortcut;
    const slot = slots[i];
    return slot && JSON.stringify(slot) === key ? undefined : slot;
  });
};
