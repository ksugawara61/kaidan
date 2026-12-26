import { defineSpec } from "spec-contract";

export const spec = defineSpec("combat", {
  slash: {
    given: "刀の当たりが化け狸に重なっている",
    when: "当たりを調べる",
    yields: [
      "化け狸の体力が 1 減ってのけぞる",
      "のけぞっている間は同じ刀が当たらない",
    ],
  },
  "shuriken.hit": {
    given: "手裏剣が化け狸に重なっている",
    when: "当たりを調べる",
    yields: ["化け狸の体力が 1 減る", "当たった手裏剣は消える"],
  },
  defeat: {
    given: "体力 1 の化け狸に刀が当たる",
    when: "当たりを調べる",
    yields: "倒した数が 1 になり、倒れて消えるまでの残りが付く",
  },
  touch: {
    given: "主人公が化け狸に触れている",
    when: "触れたかを調べる",
    yields: ["体力が 1 減り、敵と反対へはじかれる", "無敵の間は続けて減らない"],
  },
});
