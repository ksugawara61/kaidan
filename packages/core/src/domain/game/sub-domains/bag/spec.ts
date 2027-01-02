import { defineSpec } from "spec-contract";

export const spec = defineSpec("bag", {
  "gear.apart": {
    given: "剣と木の盾を装備し、パンを持っている",
    when: "持ち物を数える",
    yields: "装備は持ち物に入らず、パンの 1 つだけ",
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
  "add.last": {
    given: "剣と木の盾を装備し、道具を 19 個持っている",
    when: "パンを足す",
    yields: "装備は数えないので、20 個目として入る",
  },
  "add.full": {
    given: "持ち物がいっぱい",
    when: "パンを足す・上限を見ずにパンを持つ",
    yields: ["足すときは undefined", "上限を見ずに持つときは最後に入る"],
  },
  "replace.gear": {
    given: "剣と木の盾を装備し、パンを持っている",
    when: "武器の枠を傷んだ剣に入れ替える",
    yields: "武器の枠だけ入れ替わり、盾と持ち物は変わらない",
  },
  "gear.bonus": {
    given: "傷んで 1 下がった剣と木の盾を装備している",
    when: "装備の上乗せを出す",
    yields: "下がった分を引いた強さが攻撃・防御に乗る",
  },
  "keep.purse": {
    given: "お金と素材も持っている",
    when: "bag のどの関数でも持ち物か装備を変える",
    yields: "お金と素材はそのまま残る",
  },
  "unpaid.clear": {
    given: "払っていない物と払い済みの物を持っている",
    when: "払っていない印を外す",
    yields: "どの持ち物にも印がない",
  },
});
