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

// @react-three/fiber の native 版は require("three") で three を読む。
// three の exports は require 側で build/three.cjs を返し、これは先頭で
// process.emitWarning を呼ぶため、process にそれが無い React Native では
// 起動直後に落ちる。three.cjs の中身は three.module.js を読み直すだけなので、
// "three" は require でも import と同じ解決（three.module.js）にそろえる。
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = resolveRequest ?? context.resolveRequest;
  if (moduleName === "three") {
    return resolve({ ...context, isESMImport: true }, moduleName, platform);
  }
  return resolve(context, moduleName, platform);
};

module.exports = config;
