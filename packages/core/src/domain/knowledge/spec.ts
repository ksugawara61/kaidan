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
    given: "種類が分かった薬と、+値の分からない剣・呪いの分かった剣",
    when: "見える名前を求める",
    yields: [
      "薬は本当の名前になる",
      "+値の分からない剣は種類の名前だけ",
      "呪いの分かった剣には（呪）が付く",
    ],
  },
  summary: {
    given: "剣を装備し、パンを持っている",
    when: "持ち物の画面に出す形にまとめる",
    yields: ["装備中の剣は「外す」になる", "パンは「食べる」になる"],
  },
});
