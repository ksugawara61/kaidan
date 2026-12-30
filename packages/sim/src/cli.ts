/**
 * ボットに何回も冒険させ、結果を Markdown で出す。
 * pnpm --filter @kaidan/sim sim -- --runs 1000 --from 1 --job mage
 * job は swordsman（剣士・既定）・mage（魔法使い）・priest（僧侶）
 */
import { parseArgs } from "node:util";
import { summarize, toMarkdown } from "./report/report.ts";
import { parseJob, playOnce } from "./run/run.ts";

const { values } = parseArgs({
  options: {
    runs: { type: "string", default: "1000" },
    from: { type: "string", default: "1" },
    job: { type: "string", default: "swordsman" },
  },
});
const job = parseJob(values.job);
const runs = Number(values.runs);
const from = Number(values.from);
const results = Array.from({ length: runs }, (_, i) =>
  playOnce(from + i, undefined, job),
);
console.log(toMarkdown(summarize(results)));
