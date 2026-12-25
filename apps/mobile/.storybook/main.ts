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
};

export default config;
