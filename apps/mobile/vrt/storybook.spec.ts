import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { expect, type Page, type TestInfo, test } from "@playwright/test";
import { readStories, type StoryEntry, snapshotPath } from "./stories";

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

/**
 * 盤面（three.js）が読むプレイヤー・敵の画像と、壁と床の質感の画像。読み終えてから盤面が描かれる。
 * 床の物の画像とダメージの数字の画像は小さいので vite が data URL に埋め込み、読み込みが記録されない
 */
const BOARD_TEXTURES = ["hero", "enemies", "stone", "stone-normal"];

/** Storybook が描き終え、画像・フォントの読み込みも終わるまで待つ。board が false なら盤面の画像は待たない */
const waitForStory = async (page: Page, board: boolean): Promise<void> => {
  await page.waitForFunction(() => {
    const { __STORYBOOK_ADDONS_CHANNEL__: channel } = window as StorybookWindow;
    return channel?.last("storyRendered") !== undefined;
  });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  if (!board) return;
  // 盤面は画像を読み終えてから描くので、画像の読み込みと、そのあとの数フレームを待つ
  await page.waitForFunction(
    (names) =>
      names.every((name) =>
        performance
          .getEntriesByType("resource")
          .some((entry) => entry.name.includes(name)),
      ),
    BOARD_TEXTURES,
  );
  await page.waitForTimeout(500);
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

/**
 * 狭い端末の幅（320・360・375）でも撮るストーリー。画面の下のボタンが右へはみ出さないかを見る。
 * press があれば、その文字のボタンを押してから撮る。ベースラインは <story id>--w<幅>.png
 */
const NARROW: readonly { id: string; widths: number[]; press?: string }[] = [
  // 技のある魔法使いが階段の上でショートカットの「編集」を押したところ（「やめる」に替わる）。右下のボタンが全部出る
  { id: "dungeon--on-stairs", widths: [320, 360, 375], press: "編集" },
];

/** ストーリーを開き、描き終わるのを待って撮り、ベースラインと比べる */
const shoot = async (
  page: Page,
  testInfo: TestInfo,
  target: { story: StoryEntry; path: string; press?: string },
): Promise<void> => {
  const { story, path, press } = target;
  await page.goto(`/iframe.html?id=${story.id}&viewMode=story`);
  // 盤面のない画面（タイトルなど）には no-board タグを付ける
  await waitForStory(page, !story.tags?.includes("no-board"));
  if (press) await page.getByText(press, { exact: true }).click();
  try {
    // toHaveScreenshot は 2 回続けて同じ絵になるまで撮り直すので、three.js の描画（画像の読み込みとカメラ・キャラクターの補間）が止まるのも待てる
    await expect(page).toHaveScreenshot(path.split("/"), {
      animations: "disabled",
      maxDiffPixelRatio: MAX_DIFF_PIXEL_RATIO,
    });
  } catch (error) {
    saveActual(testInfo, path);
    throw error;
  }
};

for (const story of readStories()) {
  test(`${story.title} - ${story.name}`, async ({ page }, testInfo) =>
    shoot(page, testInfo, { story, path: snapshotPath(story) }));
  const narrow = NARROW.find((n) => n.id === story.id);
  for (const width of narrow?.widths ?? []) {
    test(`${story.title} - ${story.name}（幅 ${width}）`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 844 });
      const path = snapshotPath(story).replace(/\.png$/, `--w${width}.png`);
      await shoot(page, testInfo, { story, path, press: narrow?.press });
    });
  }
}
