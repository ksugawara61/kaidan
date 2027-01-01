import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { defineRule, type ESTree } from "@oxlint/plugins";

type Options = {
  /** 領域を並べるディレクトリ。`src/rules` なら `src/rules/<領域>/…` の <領域> ごとに見る */
  readonly root: string;
  /** 依存に数えないファイル名（テストなど） */
  readonly ignore?: readonly string[];
};

const SPECIFIER = /(?:import|export)\s[^;]*?from\s*"(\.[^"]+)"/gu;

const filesIn = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return filesIn(full);
    return /\.tsx?$/u.test(entry.name) ? [full] : [];
  });

/** rootDir の中のファイルの領域（rootDir 直下のディレクトリ名）。外なら undefined */
const areaOf = (rootDir: string, file: string): string | undefined => {
  const rel = path.relative(rootDir, file);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return undefined;
  const [area, ...rest] = rel.split(path.sep);
  return rest.length > 0 ? area : undefined;
};

/** 領域から、その領域のファイルが import する別の領域への辺 */
const areaGraph = (
  rootDir: string,
  ignore: readonly string[],
): Map<string, Set<string>> => {
  const graph = new Map<string, Set<string>>();
  for (const file of filesIn(rootDir)) {
    if (ignore.includes(path.basename(file))) continue;
    const from = areaOf(rootDir, file);
    if (from === undefined) continue;
    const edges = graph.get(from) ?? new Set<string>();
    graph.set(from, edges);
    for (const [, specifier] of readFileSync(file, "utf8").matchAll(
      SPECIFIER,
    )) {
      const to = areaOf(
        rootDir,
        path.resolve(path.dirname(file), specifier ?? ""),
      );
      if (to !== undefined && to !== from) edges.add(to);
    }
  }
  return graph;
};

/** start から goal までの領域の道（start と goal を含む）。たどり着かなければ undefined */
const pathBetween = (
  graph: Map<string, Set<string>>,
  start: string,
  goal: string,
): string[] | undefined => {
  const previous = new Map<string, string>([[start, start]]);
  const queue = [start];
  for (let area = queue.shift(); area !== undefined; area = queue.shift()) {
    if (area === goal) {
      const route = [goal];
      while (route[0] !== start)
        route.unshift(previous.get(route[0] ?? "") ?? start);
      return route;
    }
    for (const next of graph.get(area) ?? []) {
      if (previous.has(next)) continue;
      previous.set(next, area);
      queue.push(next);
    }
  }
  return undefined;
};

type Source = ESTree.ImportDeclaration["source"];

/**
 * 領域どうしで import の輪を作らない。ファイル単位では輪になっていなくても、
 * 領域 A のどれかのファイルが領域 B を読み、B のどれかのファイルが A を読んでいれば輪とみなす。
 * 輪になる import を、その import を書いたファイルで報告する
 */
export const noAreaCycle = defineRule({
  meta: {
    type: "problem",
    schema: [
      {
        type: "object",
        properties: {
          root: { type: "string" },
          ignore: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
  },
  create: (context) => {
    const options = (context.options[0] ?? {}) as Partial<Options>;
    const marker = `${path.sep}${path.normalize(options.root ?? "src/rules")}${path.sep}`;
    const index = context.filename.lastIndexOf(marker);
    if (index < 0) return {};
    const rootDir = context.filename.slice(0, index + marker.length - 1);
    const ignore = options.ignore ?? [];
    if (ignore.includes(path.basename(context.filename))) return {};
    const from = areaOf(rootDir, context.filename);
    if (from === undefined) return {};
    let graph: Map<string, Set<string>> | undefined;
    const check = (source: Source | null | undefined) => {
      if (!source || !String(source.value).startsWith(".")) return;
      const to = areaOf(
        rootDir,
        path.resolve(path.dirname(context.filename), String(source.value)),
      );
      if (to === undefined || to === from) return;
      graph ??= areaGraph(rootDir, ignore);
      const back = pathBetween(graph, to, from);
      if (!back) return;
      context.report({
        message: `領域 "${from}" から "${to}" を読むと、領域どうしの輪になります（${[from, ...back].join(" → ")}）。共通の書き方は shared に出すか、どちらか片方の領域へ寄せてください`,
        node: source,
      });
    };
    return {
      ExportAllDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ImportDeclaration: (node) => check(node.source),
    };
  },
});
