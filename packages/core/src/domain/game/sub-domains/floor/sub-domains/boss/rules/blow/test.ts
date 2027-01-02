import { specIt } from "spec-contract/vitest";
import { describe, expect } from "vitest";
import type { GameState } from "#game/types.ts";
import {
  chargeTaken,
  lair,
  movesTaken,
  ROW,
  wearing,
} from "#shared/gear/fixture.ts";
import { spec } from "./spec.ts";

describe("blow", () => {
  specIt(spec, "guard.charge", {
    given: {
      desc: "岩角の獣が突進の構えで、プレイヤーが道すじに残っている",
      run: () => lair(ROW),
    },
    when: {
      desc: "岩角の盾ありとなしで、突進を受ける",
      run: (s: GameState) => ({
        bare: chargeTaken(s),
        horn: chargeTaken(wearing(s, "horn-shield", "shield")),
        ash: chargeTaken(wearing(s, "ash-shield", "shield")),
      }),
    },
    yields: [
      {
        desc: "盾があると痛手は半分（切り上げ）",
        run: ({ bare, horn }) => {
          expect(bare).toBeGreaterThan(0);
          expect(horn).toBe(Math.ceil(bare / 2));
        },
      },
      {
        desc: "灰竜の盾は突進を弱めない（火の息のための盾）",
        run: ({ bare, ash }) => expect(ash).toBe(bare),
      },
    ],
  });
  specIt(spec, "guard.pounce", {
    given: {
      desc: "苔の大蛙が飛びかかりを構え、プレイヤーが赤い床に残っている",
      run: () =>
        lair(
          [
            "##########",
            "#........#",
            "#.@..B...#",
            "#........#",
            "#........#",
            "##########",
          ],
          0,
          "moss-toad",
        ),
    },
    when: {
      desc: "苔の盾ありとなしで、飛びかかりを受ける",
      run: (s: GameState) => ({
        bare: movesTaken(s, 3),
        moss: movesTaken(wearing(s, "moss-shield", "shield"), 3),
      }),
    },
    yields: {
      desc: "苔の盾があると痛手は半分（切り上げ）",
      run: ({ bare, moss }) => {
        expect(bare).toBeGreaterThan(0);
        expect(moss).toBe(Math.ceil(bare / 2));
      },
    },
  });
  specIt(spec, "guard.icicles", {
    given: {
      desc: "霜の大狼が氷柱落としを構え、プレイヤーが氷柱の下に残っている",
      run: () =>
        lair(
          [
            "##############",
            "#.........B..#",
            "#............#",
            "#............#",
            "#............#",
            "#...@........#",
            "#............#",
            "##############",
          ],
          0,
          "frost-wolf",
        ),
    },
    when: {
      desc: "霜狼の盾ありとなしで、氷柱落としを受ける",
      run: (s: GameState) => ({
        bare: movesTaken(s, 2),
        frost: movesTaken(wearing(s, "frost-shield", "shield"), 2),
      }),
    },
    yields: {
      desc: "霜狼の盾があると痛手は半分（切り上げ）",
      run: ({ bare, frost }) => {
        expect(bare).toBeGreaterThan(0);
        expect(frost).toBe(Math.ceil(bare / 2));
      },
    },
  });
});
