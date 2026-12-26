import { defineConfig, devices } from "@playwright/test";

/**
 * Storybook のストーリーを 1 つずつ撮って、ベースラインと比べる（VRT）。
 * ベースラインは Playwright の公式イメージ（Dockerfile.vrt）で撮ったもの。
 * フォントや描画が環境で変わるので、撮影・更新はいつもコンテナの中で行う（vrt/README.md）
 */
const PORT = 6006;

export default defineConfig({
  testDir: "./vrt",
  // ベースラインはストーリーの stories.tsx と同じディレクトリの __screenshots__/ に置く。
  // {arg}{ext} は vrt/storybook.spec.ts が渡す src/features/<feature>/__screenshots__/<story id>.png
  snapshotDir: ".",
  snapshotPathTemplate: "{snapshotDir}/{arg}{ext}",
  // ストーリー一覧を Storybook の index.json から取り、spec がストーリーごとに test を作る
  globalSetup: "./vrt/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // CI ではベースラインのないストーリーも失敗にする（書き足しは /va かコンテナでの vrt:update）
  updateSnapshots: process.env.CI ? "none" : "missing",
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    screenshot: "only-on-failure",
    // プレイヤーの待機の揺れ（一定の間隔でコマが替わる）を止め、撮るたびに同じ絵にする
    reducedMotion: "reduce",
  },
  projects: [
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  // 書き出し済みの Storybook（storybook:build）を配る。PR の preview と同じものを撮る
  webServer: {
    command: `vite preview --outDir storybook-static --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
