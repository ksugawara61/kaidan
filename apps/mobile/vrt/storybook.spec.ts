import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { expect, type Page, type TestInfo, test } from "@playwright/test";
import { readStories, snapshotPath } from "./stories";

/**
 * 差分ありとみなすピクセルの割合。390x844 で約 66px。
 * HUD の数字 1 つの違いも拾える程度にしている（curio と同じ値）
 */
const MAX_DIFF_PIXEL_RATIO = 0.0002;

/** 失敗したときの撮影結果を、ベースラインと同じ並びで置く（/va がそのままコミットする） */
const ACTUALS_DIR = resolve(__dirname, "../vrt-actuals");

/** Storybook の内部の channel。storyRendered が届いていれば描き終わっている */
type StorybookWindow = {
  __STORYBOOK_ADDONS_CHANNEL__?: { last: (event: string) => unknown };
};

/** Storybook が描き終え、画像・フォントの読み込みも終わるまで待つ */
const waitForStory = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => {
    const { __STORYBOOK_ADDONS_CHANNEL__: channel } = window as StorybookWindow;
    return channel?.last("storyRendered") !== undefined;
  });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
};

/** 撮影結果を vrt-actuals/ にコピーする。ベースラインがないときも、差分があるときも */
const saveActual = (testInfo: TestInfo, path: string): void => {
  const actual = testInfo.attachments.find((a) =>
    a.name.endsWith("-actual.png"),
  );
  if (!actual?.path || !existsSync(actual.path)) return;
  const dest = resolve(ACTUALS_DIR, path);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(actual.path, dest);
};

for (const story of readStories()) {
  test(`${story.title} - ${story.name}`, async ({ page }, testInfo) => {
    await page.goto(`/iframe.html?id=${story.id}&viewMode=story`);
    await waitForStory(page);
    const path = snapshotPath(story);
    try {
      // toHaveScreenshot は 2 回続けて同じ絵になるまで撮り直すので、Skia の描画の完了も待てる
      await expect(page).toHaveScreenshot(path.split("/"), {
        animations: "disabled",
        maxDiffPixelRatio: MAX_DIFF_PIXEL_RATIO,
      });
    } catch (error) {
      saveActual(testInfo, path);
      throw error;
    }
  });
}
