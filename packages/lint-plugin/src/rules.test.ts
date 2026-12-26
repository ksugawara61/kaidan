import { noHandlerInComponent } from "./no-handler-in-component.ts";
import { noInlineHandlerLogic } from "./no-inline-handler-logic.ts";
import { noMultipleFeatureExports } from "./no-multiple-feature-exports.ts";
import { noRedundantSubFeatureName } from "./no-redundant-sub-feature-name.ts";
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

const component = (name: string) => `export const ${name} = () => null;`;

ruleTester.run("no-redundant-sub-feature-name", noRedundantSubFeatureName, {
  invalid: [
    {
      code: component("DungeonMinimap"),
      errors: 1,
      filename:
        "/repo/src/features/dungeon/sub-features/dungeon-minimap/index.tsx",
      name: "親 feature の名前で始まる sub-feature は報告する",
    },
    {
      code: component("BoardStage"),
      errors: 1,
      filename:
        "/repo/src/features/dungeon/sub-features/board/sub-features/board-stage/index.tsx",
      name: "上位の sub-feature の名前で始まる 2 段目の sub-feature も報告する",
    },
    {
      code: component("Map"),
      errors: 1,
      filename: "/repo/src/features/dungeon/sub-features/minimap/index.tsx",
      name: "component 名がディレクトリ名と違えば報告する",
    },
  ],
  valid: [
    {
      code: component("Minimap"),
      filename: "/repo/src/features/dungeon/sub-features/minimap/index.tsx",
      name: "親の名前を繰り返さない sub-feature は許可する",
    },
    {
      code: component("Dungeon"),
      filename: "/repo/src/features/dungeon/index.tsx",
      name: "sub-feature でない feature は対象外",
    },
  ],
});

ruleTester.run("no-multiple-feature-exports", noMultipleFeatureExports, {
  invalid: [
    {
      code: "export const A = () => null; export type B = string;",
      errors: 1,
      name: "2 つ目の export（型も含む）は報告する",
    },
  ],
  valid: [
    {
      code: "type Props = { a: string }; export const A = () => null;",
      name: "component 1 つだけなら許可する",
    },
  ],
});
