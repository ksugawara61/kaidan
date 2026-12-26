import { defineRule } from "@oxlint/plugins";

const isExport = (node: { type: string }) =>
  node.type === "ExportNamedDeclaration" ||
  node.type === "ExportDefaultDeclaration" ||
  node.type === "ExportAllDeclaration";

/**
 * feature と sub-feature の index.tsx からは 1 つの component だけを export する。
 * 2 つ目以降の export 文（型の export を含む）をすべて報告する（curio の同名ルールと同じ）
 */
export const noMultipleFeatureExports = defineRule({
  meta: { type: "problem" },
  create: (context) => ({
    Program: (node) => {
      for (const statement of node.body.filter(isExport).slice(1)) {
        context.report({
          message:
            "feature の index.tsx からは一つの component のみ export できます",
          node: statement,
        });
      }
    },
  }),
});
