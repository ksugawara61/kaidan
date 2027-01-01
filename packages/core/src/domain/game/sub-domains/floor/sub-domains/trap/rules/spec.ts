import { defineSpec } from "spec-contract";

export const spec = defineSpec("trap-rules", {
  "step.poison": {
    given: "右隣に見つかっていない毒矢の罠がある",
    when: "右へ歩く",
    yields: ["罠が見つかり、体力と攻撃力が下がる", "踏んだと記録に出る"],
  },
  "step.pit": {
    given: "右隣に落とし穴がある",
    when: "右へ歩く",
    yields: ["次の階へ落ちる", "落ちた分だけ傷つく"],
  },
  search: {
    given: "隣に見つかっていない罠と、2 マス先にも罠がある",
    when: "周りを調べる",
    yields: ["隣の罠だけ見つかる", "手番を使う"],
  },
});
