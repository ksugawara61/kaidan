import { defineSpec } from "spec-contract";

export const spec = defineSpec("bag", {
  "remove.equipped": {
    given: "剣と木の盾を装備している",
    when: "剣を持ち物からなくす",
    yields: ["持ち物から剣が消える", "武器の枠は空き、盾は装備したまま"],
  },
  "remove.loose": {
    given: "剣を装備し、パンを持っている",
    when: "パンを持ち物からなくす",
    yields: "装備は同じ値のまま",
  },
  "spend.one": {
    given: "5 本の矢の束と、1 本だけの矢の束",
    when: "それぞれ 1 本減らす",
    yields: ["5 本の束は 4 本になる", "1 本の束は持ち物からなくなる"],
  },
  "decrement.zero": {
    given: "回数が 1 の杖",
    when: "2 回、回数を減らす",
    yields: "回数は -1 になっても持ち物に残る（振れるかは呼び出し側が見る）",
  },
  "add.bundle": {
    given: "払っていない 3 本の矢の束を持っている",
    when: "2 本の矢（払い済み）を足す",
    yields: ["同じ束の 5 本になる", "払っていない代金はそのまま残る"],
  },
  "add.full": {
    given: "持ち物がいっぱい",
    when: "パンを足す・上限を見ずにパンを持つ",
    yields: ["足すときは undefined", "上限を見ずに持つときは最後に入る"],
  },
  "equip.toggle": {
    given: "剣を持っていて、何も装備していない",
    when: "剣を 2 回装備する",
    yields: ["1 回目で武器の枠に入る", "2 回目で外れる"],
  },
  "replace.item": {
    given: "剣を装備している",
    when: "傷んだ剣に入れ替える",
    yields: "同じ場所の剣が入れ替わり、装備は変わらない",
  },
  "only.bag": {
    given: "ゲームの状態全体（店・床の道具・ログなども入っている）",
    when: "bag のどの関数にもそのまま渡す",
    yields:
      "どれも持ち物と装備の 2 つだけを返す（ほかの項目の古い値を返さない）",
  },
  "unpaid.clear": {
    given: "払っていない物と払い済みの物を持っている",
    when: "払っていない印を外す",
    yields: "どの持ち物にも印がない",
  },
});
