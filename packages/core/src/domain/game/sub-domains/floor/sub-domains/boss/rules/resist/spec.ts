import { defineSpec } from "spec-contract";

export const spec = defineSpec("resist", {
  seal: {
    given: "突進の予告中のボス",
    when: "封印の杖を当てる",
    yields: ["予告が消える", "封印は 6 手だけ効き、そのあいだ大技を予告しない"],
  },
  "resist.sleep": {
    given: "ボス",
    when: "眠りを 4 回かける",
    yields: ["3 手・2 手・1 手と短くなる", "4 回目は効かない"],
  },
  "resist.confuse": {
    given: "ボス",
    when: "混乱させる",
    yields: "効かない",
  },
  "magic.half": {
    when: "強さ 20 の魔法を岩角の獣・灰の竜・ネズミに当てる",
    yields: "岩角の獣には半分の 10、魔法に強い灰の竜には 6、ネズミには 20 通る",
  },
  "pray.boss": {
    given: "体力 5 / 20 の僧侶",
    when: "岩角の獣の大部屋・灰の竜の大部屋・道中で祈る",
    yields: [
      "岩角の獣の前ではふだんの 15% しか届かず 2 戻る",
      "灰の竜の前ではふだんの 40% で 4 戻る",
      "道中ではいつもどおり最大の 4 割（8）戻る",
    ],
  },
});
