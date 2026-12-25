import { defineRule } from "@oxlint/plugins";
import { calleeName, isWithinComponent } from "./scope.ts";

/**
 * コンポーネントの中での変数宣言を禁止する。許すのは `const { … } = useService()` だけ。
 * ハンドラーや計算した値は useService で作って返す。
 */
export const noHandlerInComponent = defineRule({
  meta: { type: "problem" },
  create: (context) => ({
    VariableDeclarator: (node) => {
      if (calleeName(node.init) === "useService") return;
      if (node.id.type === "Identifier" && /^[A-Z]/.test(node.id.name)) return;
      if (!isWithinComponent(node)) return;
      context.report({
        message: `コンポーネントの中で ${context.sourceCode.getText(node.id)} を宣言できません。値やハンドラーは service.ts の useService で作って返してください。`,
        node,
      });
    },
  }),
});
