import { defineSpec } from "spec-contract";

export const spec = defineSpec("knowledge", {
  create: {
    when: "冒険の始めに見た目を割り当てる",
    yields: [
      "薬・石板の種類ごとに違う見た目の名前が付く",
      "シードが違えば割り当ても変わる",
    ],
  },
  "name.unknown": {
    given: "まだ分からない薬に名前を付けている",
    when: "見える名前を求める",
    yields: "見た目の名前に付けた名前が添えられる",
  },
  "name.known": {
    given: "種類が分かった薬と、傷んでいない剣・2 傷んだ剣",
    when: "見える名前を求める",
    yields: [
      "薬は本当の名前になる",
      "傷んでいない剣は種類の名前だけ",
      "傷んだ剣には下がった分（-2）が付く",
    ],
  },
  summary: {
    given: "パンと、払っていない矢の束を持っている",
    when: "持ち物の画面に出す形にまとめる",
    yields: [
      "パンは「食べる」になる",
      "矢は「撃つ」で、名前に未払いの代金を添える",
    ],
  },
});
