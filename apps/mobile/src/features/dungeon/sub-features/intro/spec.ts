import { defineSpec } from "spec-contract";

export const spec = defineSpec("dungeon-intro", {
  arrive: {
    given: "この 1 手でボスのいる最下階に降りた",
    when: "登場シーンを流すかを決める",
    yields: "ボスの名前とダンジョンの名前を出す",
  },
  fighting: {
    given: "最下階でボスと戦っている（この 1 手では階が変わっていない）",
    when: "登場シーンを流すかを決める",
    yields: "流さない",
  },
  resume: {
    given: "最下階で中断し、「続きから」で戻った（最後の 1 手がない）",
    when: "登場シーンを流すかを決める",
    yields: "流さない",
  },
  "no-boss": {
    given: "ボスのいない階に降りた",
    when: "登場シーンを流すかを決める",
    yields: "流さない",
  },
});
