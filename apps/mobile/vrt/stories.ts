import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/** Storybook の index.json のストーリー 1 つ */
export type StoryEntry = {
  id: string;
  title: string;
  name: string;
  /** ./src/features/<feature>/stories.tsx */
  importPath: string;
  type: "story" | "docs";
  tags?: string[];
};

/** global-setup が書き、spec が読む。テストを集める段階では Storybook に問い合わせられないため */
const STORIES_FILE = resolve(__dirname, ".stories.json");

/** VRT の対象。no-vrt タグを付けたストーリーは撮らない */
export const fetchStories = async (baseURL: string): Promise<StoryEntry[]> => {
  const response = await fetch(`${baseURL}/index.json`);
  if (!response.ok) {
    throw new Error(`index.json を読めません: ${response.status}`);
  }
  const index = (await response.json()) as {
    entries: Record<string, StoryEntry>;
  };
  return Object.values(index.entries).filter(
    (entry) => entry.type === "story" && !entry.tags?.includes("no-vrt"),
  );
};

export const writeStories = (stories: StoryEntry[]): void =>
  writeFileSync(STORIES_FILE, JSON.stringify(stories, null, 2));

/** global-setup の前（--list など）はファイルがないので空にする */
export const readStories = (): StoryEntry[] => {
  try {
    return JSON.parse(readFileSync(STORIES_FILE, "utf8")) as StoryEntry[];
  } catch {
    return [];
  }
};

/**
 * ベースラインの置き場所（アプリのルートから）。
 * stories.tsx の隣の __screenshots__/<story id>.png
 */
export const snapshotPath = (story: StoryEntry): string =>
  join(
    dirname(story.importPath).replace(/^\.\//, ""),
    "__screenshots__",
    `${story.id}.png`,
  );
