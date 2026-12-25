import type { FullConfig } from "@playwright/test";
import { fetchStories, writeStories } from "./stories";

/** webServer が Storybook を配りはじめたあとに、撮るストーリーの一覧を書き出す */
const globalSetup = async (config: FullConfig): Promise<void> => {
  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) throw new Error("playwright.config.ts に baseURL がありません");
  const stories = await fetchStories(baseURL);
  writeStories(stories);
  console.log(`VRT の対象: ${stories.length} ストーリー`);
};

export default globalSetup;
