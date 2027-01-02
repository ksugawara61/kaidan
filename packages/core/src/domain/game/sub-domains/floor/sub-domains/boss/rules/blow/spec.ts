import { defineSpec } from "spec-contract";

export const spec = defineSpec("blow", {
  "guard.charge": {
    given: "岩角の獣が突進の構えで、プレイヤーが道すじに残っている",
    when: "岩角の盾ありとなしで、突進を受ける",
    yields: [
      "盾があると痛手は半分（切り上げ）",
      "灰竜の盾は突進を弱めない（火の息のための盾）",
    ],
  },
  "guard.pounce": {
    given: "苔の大蛙が飛びかかりを構え、プレイヤーが赤い床に残っている",
    when: "苔の盾ありとなしで、飛びかかりを受ける",
    yields: "苔の盾があると痛手は半分（切り上げ）",
  },
  "guard.icicles": {
    given: "霜の大狼が氷柱落としを構え、プレイヤーが氷柱の下に残っている",
    when: "霜狼の盾ありとなしで、氷柱落としを受ける",
    yields: "霜狼の盾があると痛手は半分（切り上げ）",
  },
});
