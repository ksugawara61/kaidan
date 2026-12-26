/**
 * ボットに何回も冒険させ、結果を Markdown で出す。
 * pnpm --filter @kaidan/sim sim -- --runs 1000 --from 1
 */
import { parseArgs } from "node:util";
import { summarize, toMarkdown } from "./report/report.ts";
import { playOnce } from "./run/run.ts";

const { values } = parseArgs({
  options: {
    runs: { type: "string", default: "1000" },
    from: { type: "string", default: "1" },
  },
});
const runs = Number(values.runs);
const from = Number(values.from);
const results = Array.from({ length: runs }, (_, i) => playOnce(from + i));
console.log(toMarkdown(summarize(results)));
