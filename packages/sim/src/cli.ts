/**
 * ボットに何回も冒険させ、結果を Markdown で出す。
 * pnpm --filter @kaidan/sim sim -- --runs 1000 --from 1 --job mage
 * job は swordsman（剣士・既定）・warrior（戦士）・mage（魔法使い）・priest（僧侶）。
 * dungeon は deep（灰の深淵・地下 25 階・既定）・shallow（岩角の洞・地下 5 階）・moss（水苔の岩屋・地下 7 階）・frost（霜の坑道・地下 13 階）。
 * weapon（horn-sword・moss-sword・frost-sword・ash-sword）と shield（horn-shield・moss-shield・frost-shield・ash-shield）で工房の装備を持ち込む
 */
import { parseArgs } from "node:util";
import { summarize, toMarkdown } from "./report/report.ts";
import { parseDungeon, parseGear, parseJob, playOnce } from "./run/run.ts";

const { values } = parseArgs({
  options: {
    runs: { type: "string", default: "1000" },
    from: { type: "string", default: "1" },
    job: { type: "string", default: "swordsman" },
    dungeon: { type: "string", default: "deep" },
    weapon: { type: "string", default: "" },
    shield: { type: "string", default: "" },
  },
});
const job = parseJob(values.job);
const dungeon = parseDungeon(values.dungeon);
const weapon = parseGear(values.weapon, "weapon");
const shield = parseGear(values.shield, "shield");
const loadout = { ...(weapon && { weapon }), ...(shield && { shield }) };
const runs = Number(values.runs);
const from = Number(values.from);
const results = Array.from({ length: runs }, (_, i) =>
  playOnce(from + i, undefined, { job, dungeon, loadout }),
);
console.log(toMarkdown(summarize(results)));
