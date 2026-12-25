import { defineRule } from "@oxlint/plugins";
import { isBlockFunction } from "./scope.ts";

/** JSX の on* props にブロック本体の関数を渡すことを禁止する。処理は handle* に切り出す */
export const noInlineHandlerLogic = defineRule({
  meta: { type: "problem" },
  create: (context) => ({
    JSXAttribute: (node) => {
      if (
        node.name.type !== "JSXIdentifier" ||
        !/^on[A-Z]/.test(node.name.name)
      )
        return;
      const value = node.value;
      if (value?.type !== "JSXExpressionContainer") return;
      if (!isBlockFunction(value.expression as never)) return;
      context.report({
        message: `${node.name.name} にブロック本体の関数を渡せません。処理は useService の handle* に切り出してください。`,
        node: value,
      });
    },
  }),
});
