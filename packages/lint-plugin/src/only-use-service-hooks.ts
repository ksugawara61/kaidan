import { defineRule } from "@oxlint/plugins";
import { calleeName, isWithinComponent } from "./scope.ts";

/**
 * コンポーネントの中で useService 以外の hook を呼ぶことを禁止する。
 * 状態や hook は feature の service.ts の useService にまとめ、画面はその結果を描くだけにする。
 */
export const onlyUseServiceHooks = defineRule({
  meta: { type: "problem" },
  create: (context) => ({
    CallExpression: (node) => {
      const name = calleeName(node);
      if (!name || !/^use[A-Z]/.test(name) || name === "useService") return;
      if (!isWithinComponent(node)) return;
      context.report({
        message: `コンポーネントの中で ${name} は呼べません。hook は service.ts の useService にまとめ、useService を 1 回だけ呼んでください。`,
        node,
      });
    },
  }),
});
