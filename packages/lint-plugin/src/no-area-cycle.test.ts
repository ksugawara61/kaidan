import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { noAreaCycle } from "./no-area-cycle.ts";
import { ruleTester } from "./rule-tester.ts";

/** src/rules/<領域>/<file> の形の一時ディレクトリを作る */
const project = (files: Record<string, string>): string => {
  const dir = mkdtempSync(path.join(tmpdir(), "no-area-cycle-"));
  for (const [name, code] of Object.entries(files)) {
    const file = path.join(dir, "src/rules", name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, code);
  }
  return path.join(dir, "src/rules");
};

const options = [{ root: "src/rules", ignore: ["test.ts"] }];

// item → throw → item（ファイルは別で、ファイル単位では輪にならない）
const twoAreas = project({
  "item/use.ts": 'import { t } from "../throw/index.ts";\n',
  "item/inventory.ts": "export const take = 1;\n",
  "throw/index.ts": 'import { take } from "../item/inventory.ts";\n',
});
// staff → throw → item → staff の 3 つ
const threeAreas = project({
  "item/index.ts": 'import { z } from "../staff/index.ts";\n',
  "staff/index.ts": 'import { t } from "../throw/index.ts";\n',
  "throw/index.ts": 'import { take } from "../item/index.ts";\n',
});
// 一方向だけ。テストの import は数えない
const oneWay = project({
  "inventory/index.ts": "export const take = 1;\n",
  "use/index.ts": 'import { t } from "../throw/index.ts";\n',
  "throw/index.ts": 'import { take } from "../inventory/index.ts";\n',
  "inventory/test.ts": 'import { t } from "../throw/index.ts";\n',
  "shared/index.ts": "export const withLog = 1;\n",
});

/** src/domain の下の rules/ だけを、フォルダーごとに 1 領域と数える */
const nested = (() => {
  const dir = mkdtempSync(path.join(tmpdir(), "no-area-cycle-"));
  const files: Record<string, string> = {
    "game/rules/turn/index.ts":
      'import { a } from "../../sub-domains/shop/rules/index.ts";\n',
    "game/sub-domains/shop/rules/index.ts":
      'import { c } from "./checkout/index.ts";\nimport { t } from "../types.ts";\n',
    "game/sub-domains/shop/rules/checkout/index.ts":
      'import { g } from "../../../../rules/gather/index.ts";\n',
    "game/rules/gather/index.ts": "export const g = 1;\n",
    "game/sub-domains/shop/types.ts": "export type T = 1;\n",
    "game/sub-domains/shop/index.ts": "export const s = 1;\n",
  };
  for (const [name, code] of Object.entries(files)) {
    const file = path.join(dir, "src/domain", name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, code);
  }
  return path.join(dir, "src/domain");
})();
const withinOptions = [{ root: "src/domain", within: "rules" }];

ruleTester.run("no-area-cycle（within）", noAreaCycle, {
  invalid: [
    {
      code: 'import { s } from "../../../../rules/turn/index.ts";',
      errors: [
        {
          message:
            /game\/shop\/rules\/checkout → game\/rules\/turn → game\/shop\/rules → game\/shop\/rules\/checkout/u,
        },
      ],
      filename: path.join(
        nested,
        "game/sub-domains/shop/rules/checkout/index.ts",
      ),
      name: "rules/ の下のフォルダーは、持ち主の rules/ とは別の領域として輪を見る",
      options: withinOptions,
    },
  ],
  valid: [
    {
      code: 'import { g } from "../../../../rules/gather/index.ts";',
      filename: path.join(
        nested,
        "game/sub-domains/shop/rules/checkout/index.ts",
      ),
      name: "一方向の rules/ どうしは許す",
      options: withinOptions,
    },
    {
      code: 'import { t } from "./types.ts";',
      filename: path.join(nested, "game/sub-domains/shop/index.ts"),
      name: "rules/ の外のファイルは見ない",
      options: withinOptions,
    },
  ],
});

ruleTester.run("no-area-cycle", noAreaCycle, {
  invalid: [
    {
      code: 'import { take } from "../item/inventory.ts";',
      errors: [{ message: /"throw" から "item"/u }],
      filename: path.join(twoAreas, "throw/index.ts"),
      name: "別のファイルどうしでも、領域で見て輪になれば報告する",
      options,
    },
    {
      code: 'import { t } from "../throw/index.ts";',
      errors: [{ message: /item → throw → item/u }],
      filename: path.join(twoAreas, "item/use.ts"),
      name: "輪の反対側の import も報告し、輪の道を出す",
      options,
    },
    {
      code: 'import { take } from "../item/index.ts";',
      errors: [{ message: /throw → item → staff → throw/u }],
      filename: path.join(threeAreas, "throw/index.ts"),
      name: "3 つの領域の輪も報告する",
      options,
    },
  ],
  valid: [
    {
      code: 'import { take } from "../inventory/index.ts";',
      filename: path.join(oneWay, "throw/index.ts"),
      name: "一方向の依存は許す（テストの import は数えない）",
      options,
    },
    {
      code: 'import { t } from "../throw/index.ts";\nimport { w } from "../shared/index.ts";',
      filename: path.join(oneWay, "use/index.ts"),
      name: "輪にならない領域への import は許す",
      options,
    },
    {
      code: 'import { t } from "../throw/index.ts";',
      filename: path.join(oneWay, "inventory/test.ts"),
      name: "ignore のファイルは見ない",
      options,
    },
  ],
});

/** 上と同じ形を、2 段以上さかのぼる所だけ別名で書いた一時ディレクトリ */
const aliased = (() => {
  const dir = mkdtempSync(path.join(tmpdir(), "no-area-cycle-"));
  const files: Record<string, string> = {
    "game/rules/turn/index.ts":
      'import { a } from "#game/sub-domains/shop/rules/index.ts";\n',
    "game/sub-domains/shop/rules/index.ts":
      'import { c } from "./checkout/index.ts";\nimport { t } from "../types.ts";\n',
    "game/sub-domains/shop/rules/checkout/index.ts":
      'import { g } from "#game/rules/gather/index.ts";\nimport { r } from "#shared/rng/index.ts";\n',
    "game/rules/gather/index.ts":
      'import { x } from "#systems/map/index.ts";\nimport { v } from "vitest";\n',
    "game/sub-domains/shop/types.ts": "export type T = 1;\n",
    "shared/rng/index.ts": "export const r = 1;\n",
  };
  for (const [name, code] of Object.entries(files)) {
    const file = path.join(dir, "src/domain", name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, code);
  }
  return path.join(dir, "src/domain");
})();
const aliasOptions = [
  {
    aliases: { "#game/": "game/", "#shared/": "shared/" },
    root: "src/domain",
    within: "rules",
  },
];

ruleTester.run("no-area-cycle（aliases）", noAreaCycle, {
  invalid: [
    {
      code: 'import { s } from "#game/rules/turn/index.ts";',
      errors: [
        {
          message:
            /game\/shop\/rules\/checkout → game\/rules\/turn → game\/shop\/rules → game\/shop\/rules\/checkout/u,
        },
      ],
      filename: path.join(
        aliased,
        "game/sub-domains/shop/rules/checkout/index.ts",
      ),
      name: "別名で書いた import も、相対パスと同じ領域へたどって輪を見る",
      options: aliasOptions,
    },
    {
      code: 'import { s } from "../../../../rules/turn/index.ts";',
      errors: [{ message: /game\/rules\/turn → game\/shop\/rules/u }],
      filename: path.join(
        aliased,
        "game/sub-domains/shop/rules/checkout/index.ts",
      ),
      name: "相対パスの import も、別名で書かれた辺とつないで輪を見る",
      options: aliasOptions,
    },
  ],
  valid: [
    {
      code: 'import { g } from "#game/rules/gather/index.ts";',
      filename: path.join(
        aliased,
        "game/sub-domains/shop/rules/checkout/index.ts",
      ),
      name: "一方向なら別名でも許す",
      options: aliasOptions,
    },
    {
      code: 'import { x } from "#systems/map/index.ts";\nimport { v } from "vitest";',
      filename: path.join(aliased, "game/rules/gather/index.ts"),
      name: "aliases にない別名と外部の module は数えない",
      options: aliasOptions,
    },
    {
      code: 'import { s } from "#game/rules/turn/index.ts";',
      filename: path.join(
        aliased,
        "game/sub-domains/shop/rules/checkout/index.ts",
      ),
      name: "aliases を渡さなければ、別名はたどらない",
      options: [{ root: "src/domain", within: "rules" }],
    },
  ],
});
