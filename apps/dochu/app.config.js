// GitHub Pages のサブパス（/kaidan/dochu/）へ置くときは、EXPO_PUBLIC_BASE_URL に
// そのパスを渡して書き出す。手元の `pnpm web` では空のままで、ルートで動く。
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    baseUrl: process.env.EXPO_PUBLIC_BASE_URL ?? "",
  },
});
