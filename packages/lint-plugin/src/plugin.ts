import { definePlugin } from "@oxlint/plugins";
import { noAreaCycle } from "./no-area-cycle.ts";
import { noHandlerInComponent } from "./no-handler-in-component.ts";
import { noInlineHandlerLogic } from "./no-inline-handler-logic.ts";
import { noMultipleFeatureExports } from "./no-multiple-feature-exports.ts";
import { noRedundantSubFeatureName } from "./no-redundant-sub-feature-name.ts";
import { onlyUseServiceHooks } from "./only-use-service-hooks.ts";

/** kaidan の oxlint の JS プラグイン。file-contract では書けない、関数の中身の規約と、領域どうしの輪の禁止を持つ */
export default definePlugin({
  meta: { name: "kaidan" },
  rules: {
    "no-area-cycle": noAreaCycle,
    "no-handler-in-component": noHandlerInComponent,
    "no-inline-handler-logic": noInlineHandlerLogic,
    "no-multiple-feature-exports": noMultipleFeatureExports,
    "no-redundant-sub-feature-name": noRedundantSubFeatureName,
    "only-use-service-hooks": onlyUseServiceHooks,
  },
});
