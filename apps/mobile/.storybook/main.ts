import type { StorybookConfig } from "@storybook/react-native-web-vite";

const config: StorybookConfig = {
  framework: {
    // ref: https://storybook.js.org/docs/get-started/frameworks/react-native-web-vite
    name: "@storybook/react-native-web-vite",
    options: {
      modulesToTranspile: [
        "react-native-gesture-handler",
        "react-native-reanimated",
        "react-native-worklets",
      ],
      pluginReactOptions: {
        babel: { plugins: ["react-native-worklets/plugin"] },
      },
    },
  },
  stories: ["../src/**/stories.tsx"],
  // @/shared/features などの import を tsconfig の paths で解決する（Metro は Expo が既定で解決する）
  viteFinal: (vite) => ({
    ...vite,
    resolve: { ...vite.resolve, tsconfigPaths: true },
  }),
};

export default config;
