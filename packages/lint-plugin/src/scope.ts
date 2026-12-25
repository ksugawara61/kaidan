import type { ESTree } from "@oxlint/plugins";

type Node = ESTree.Node;

const parentOf = (node: Node): Node | undefined =>
  (node as { parent?: Node | null }).parent ?? undefined;

/** node の親を近い順に並べる */
export const ancestors = (node: Node): Node[] => {
  const result: Node[] = [];
  for (let p = parentOf(node); p; p = parentOf(p)) result.push(p);
  return result;
};

/** `function Name() {}` か `const Name = () => {}` で宣言された関数なら、その名前 */
export const declaredFunctionName = (node: Node): string | undefined => {
  if (node.type === "FunctionDeclaration") return node.id?.name;
  if (
    node.type !== "ArrowFunctionExpression" &&
    node.type !== "FunctionExpression"
  ) {
    return undefined;
  }
  const declarator = parentOf(node);
  if (declarator?.type !== "VariableDeclarator" || declarator.init !== node)
    return undefined;
  return declarator.id.type === "Identifier" ? declarator.id.name : undefined;
};

/** JSX コンポーネント（大文字で始まる名前の関数）の内側にあるか */
export const isWithinComponent = (node: Node): boolean =>
  ancestors(node).some((a) => /^[A-Z]/.test(declaredFunctionName(a) ?? ""));

/** 呼び出しの関数名（`useFoo()` の useFoo）。メソッド呼び出しは undefined */
export const calleeName = (node: Node | null | undefined): string | undefined =>
  node?.type === "CallExpression" && node.callee.type === "Identifier"
    ? node.callee.name
    : undefined;

/** ブロック本体を持つ関数か */
export const isBlockFunction = (node: Node): boolean =>
  (node.type === "ArrowFunctionExpression" ||
    node.type === "FunctionExpression") &&
  node.body?.type === "BlockStatement";
