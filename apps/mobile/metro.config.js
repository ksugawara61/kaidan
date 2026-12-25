const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

// packages/core のソースを Metro が監視・変換できるようにする
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(workspaceRoot, "packages/core"),
];

module.exports = config;
