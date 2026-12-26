# 道中（試作）

和風の横スクロールアクション。笠の旅人が道中を走り、刀と手裏剣で化け狸を退けながら、小判を拾って鳥居を目指す。
今は 1 面だけの試作で、町（店や人と話す）はまだない。

## 遊び方

https://ksugawara61.github.io/kaidan/dochu/ で遊べる（main に入るたびに更新）。iPhone は横向きで、Safari の共有から「ホーム画面に追加」すると全画面で開く。
ボタンは指ごとに受けるので、走りながら跳ぶ・斬るを同時に押せる。

| 操作                       | 画面のボタン | キーボード（web） |
| -------------------------- | ------------ | ----------------- |
| 左右に走る                 | ◀ ▶          | 矢印・A/D         |
| 跳ぶ（長押しで高く）       | 跳           | Z・スペース・上   |
| 斬る（刀）                 | 斬           | X                 |
| 投げる（手裏剣、2 枚まで） | 投           | C                 |

体力は 3。化け狸に触れると 1 減り、0 になるか穴に落ちると「無念」。鳥居に触れると面クリア。

```sh
pnpm --filter @kaidan/dochu web        # ブラウザで遊ぶ
pnpm --filter @kaidan/dochu ios        # iOS（開発ビルド）
```

## 構成

- `packages/dochu-core`（`@kaidan/dochu-core`）: 1 フレーム（1/60 秒）ずつ進める純粋な TS。`step(stage, state, input)` が次の状態を返す。
  層は kaidan の core と同じ domain → systems → rules で、当たり判定はタイルとの矩形判定を自作している（物理エンジンは使わない）。
  走りの加速・コヨーテタイム・先行入力・小ジャンプなど手触りの数値は `domain/tuning/tuning.ts` にまとめている
- `apps/dochu`: Expo＋react-native-skia。`features/road` が面の画面で、時計（requestAnimationFrame で 1/60 秒ずつ）と入力を持つ。
  `sub-features/scene` が Skia の Canvas で描き、絵はタイルセットやコマの並びから Atlas でまとめて切り出す（最近傍で拡大）

## 面と絵

- 面は [Tiled](https://www.mapeditor.org/) のマップ（`assets/stages/road-1.json`）。最初のタイル層が当たりのある地形、「飾り」の層が描くだけのタイル、
  オブジェクト層の class（player・tanuki・koban・goal）が置き物。最初の形は `scripts/stage.mjs` が文字の絵から作った。Tiled で直したら JSON をそのまま使う
- 絵はすべて自作のドット絵で、スクリプトから作る（`node apps/dochu/scripts/<name>.mjs`）
  - `characters.mjs`: 主人公（13 コマ）・化け狸（4 コマ）・手裏剣と小判。kaidan の `apps/mobile/scripts/pixel-art.mjs` の部品の仕組みを使う
  - `tiles.mjs`: 地形と飾りのタイル（16px、16 枚）
  - `scenery.mjs`: 背景（遠くの山・町並み、横につながる 512px）と鳥居
- 文字を足したら `python3 apps/mobile/scripts/font-subset.py <DotGothic16-Regular.ttf>` を流し直す（kaidan と道中の両方のフォントを作る）
