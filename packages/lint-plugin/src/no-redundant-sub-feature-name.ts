import { defineRule, type ESTree } from "@oxlint/plugins";

const SUB_FEATURES = "sub-features";

const toPascalCase = (kebab: string): string =>
  kebab
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");

/**
 * `…/<feature>/sub-features/<a>/sub-features/<b>/index.tsx` から
 * 自身の名前（b）と祖先の名前（feature・a）を取り出す。sub-feature でなければ null
 */
const parseSubFeaturePath = (
  filename: string,
): { ancestors: string[]; name: string } | null => {
  const segments = filename.split(/[\\/]/u);
  const nameIndex = segments.length - 2;
  if (segments[nameIndex - 1] !== SUB_FEATURES) return null;
  const ancestors = segments.flatMap((segment, index) =>
    segment === SUB_FEATURES && index > 0 && index < nameIndex
      ? [segments[index - 1] ?? ""]
      : [],
  );
  return { ancestors, name: segments[nameIndex] ?? "" };
};

type Statement = ESTree.Program["body"][number];

const exportedIdentifiers = (
  statement: Statement,
): (ESTree.BindingIdentifier | ESTree.ModuleExportName)[] => {
  if (statement.type !== "ExportNamedDeclaration") return [];
  const { declaration } = statement;
  if (declaration?.type === "VariableDeclaration") {
    return declaration.declarations.flatMap(({ id }) =>
      id.type === "Identifier" ? [id] : [],
    );
  }
  if (declaration?.type === "FunctionDeclaration" && declaration.id) {
    return [declaration.id];
  }
  return statement.specifiers.map(({ exported }) => exported);
};

const nameOf = (
  node: ESTree.BindingIdentifier | ESTree.ModuleExportName,
): string => (node.type === "Literal" ? String(node.value) : node.name);

/**
 * sub-feature の名前に、親 feature（と上位の sub-feature）の名前を繰り返さない。
 * パスがスコープを表すので、`dungeon/sub-features/dungeon-minimap` は `minimap` で足りる。
 * あわせて、export する component 名をディレクトリ名の PascalCase に揃え、
 * ディレクトリだけ改名して component 名に親の名前が残るのを防ぐ（curio の同名ルールと同じ）
 */
export const noRedundantSubFeatureName = defineRule({
  meta: { type: "problem" },
  create: (context) => ({
    Program: (node) => {
      const parsed = parseSubFeaturePath(context.filename);
      if (parsed === null) return;
      const { ancestors, name } = parsed;
      const redundant = ancestors
        .filter((ancestor) => name.startsWith(`${ancestor}-`))
        .reduce<string | undefined>(
          (longest, ancestor) =>
            longest !== undefined && longest.length >= ancestor.length
              ? longest
              : ancestor,
          undefined,
        );
      if (redundant !== undefined) {
        context.report({
          message: `sub-feature "${name}" が親の名前 "${redundant}" を繰り返しています。パスがスコープを表すので "${name.slice(redundant.length + 1)}" のように親の名前を外してください`,
          node,
        });
      }
      const expected = toPascalCase(name);
      for (const exported of node.body.flatMap(exportedIdentifiers)) {
        if (nameOf(exported) === expected) continue;
        context.report({
          message: `sub-feature の component 名はディレクトリ名 "${name}" に合わせて "${expected}" にしてください`,
          node: exported,
        });
      }
    },
  }),
});
