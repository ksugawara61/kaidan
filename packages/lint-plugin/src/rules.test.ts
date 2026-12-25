import { noHandlerInComponent } from "./no-handler-in-component.ts";
import { noInlineHandlerLogic } from "./no-inline-handler-logic.ts";
import { onlyUseServiceHooks } from "./only-use-service-hooks.ts";
import { ruleTester } from "./rule-tester.ts";

ruleTester.run("only-use-service-hooks", onlyUseServiceHooks, {
  invalid: [
    {
      code: "const A = () => { useState(); return null; };",
      errors: 1,
      name: "コンポーネント内の hook は報告する",
    },
    {
      code: "function A() { useWindowDimensions(); return null; }",
      errors: 1,
      name: "function 宣言のコンポーネントも対象",
    },
    {
      code: "const A = () => { const f = () => useMemo(() => 1, []); return null; };",
      errors: 1,
      name: "入れ子の関数の中も対象",
    },
  ],
  valid: [
    {
      code: "const A = () => { useService(); return null; };",
      name: "useService は許す",
    },
    {
      code: "const useService = () => { useState(); };",
      name: "useService の中は対象外",
    },
    {
      code: "const A = () => { foo.useBar(); return null; };",
      name: "メソッド呼び出しは対象外",
    },
  ],
});

ruleTester.run("no-handler-in-component", noHandlerInComponent, {
  invalid: [
    {
      code: "const A = () => { const x = 1; return null; };",
      errors: 1,
      name: "値の宣言は報告する",
    },
    {
      code: "const A = () => { const { a } = useService(); const h = () => a; return null; };",
      errors: 1,
      name: "ハンドラーの宣言は報告する",
    },
  ],
  valid: [
    {
      code: "const A = () => { const { a } = useService(); return a; };",
      name: "useService の結果は許す",
    },
    {
      code: "const useService = () => { const x = 1; return { x }; };",
      name: "コンポーネントの外は対象外",
    },
  ],
});

ruleTester.run("no-inline-handler-logic", noInlineHandlerLogic, {
  invalid: [
    {
      code: "const A = () => <B onPress={() => { go(); }} />;",
      errors: 1,
      name: "ブロック本体の関数は報告する",
    },
  ],
  valid: [
    {
      code: "const A = () => <B onPress={handlePress} />;",
      name: "ハンドラーを渡すのは許す",
    },
    {
      code: "const A = () => <B onPress={() => go(1)} />;",
      name: "式本体の関数は許す",
    },
  ],
});
