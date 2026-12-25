# kaidan

iOS 向けのターン制ローグライク。1 マスずつ歩いて敵を倒し、階段で下の階へ進む。

## 構成

```text
packages/core   ゲームのロジック（純粋な TS、外部依存なし）
apps/mobile     Expo＋react-native-skia のアプリ（描画・操作・保存）
packages/lint-plugin  oxlint の JS プラグイン（画面と useService の規約）
```

ルールはすべて `@kaidan/core` に置き、アプリは描画と入力だけを持つ。
`step(state, action)` が次の状態を返す純粋な関数で、乱数の内部状態も `GameState` に入っているので、

- 同じシードと同じ行動列なら必ず同じ結果になる（`replay`）
- 状態を JSON にすればそのままセーブになる（`serialize` / `deserialize`）
- テストは乱数や時刻をモックせずに書ける

### packages/core のレイヤー

`src/<層>/<領域>/<file>` の深さに固定し、上の層から下の層にだけ依存する（`oxlint.config.ts` の file-contract で強制）。

| 層         | 中身                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| `index.ts` | 公開 API。下の層の値を公開名で export するだけ                                                               |
| `rules`    | 1 手ずつのターン処理（プレイヤーの行動 → 敵の手番 → 視界）                                                   |
| `systems`  | 部屋と通路のマップ生成・シャドウキャスティングの視界・BFS の経路探索                                         |
| `domain`   | 状態の型・シード付き乱数（mulberry32）・座標・敵の能力と階ごとの伸び・レベルと経験値・セーブ（古い版の移行） |

### apps/mobile の role

curio の feature の role と同じ名前で、`oxlint.config.mts` に契約を書いている。

| ファイル                                   | 役割                                                                                                                         |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `src/app.tsx`                              | Provider を並べて画面を置く                                                                                                  |
| `features/<f>/index.tsx`                   | 画面。`./service` から `useService` だけを import し、その結果を部品に渡す                                                   |
| `features/<f>/components/*.tsx`            | props だけで描く部品（Skia の盤面・HUD・ボタン）                                                                             |
| `features/<f>/service.ts`                  | `useService`。状態・hook・ジェスチャーを持ち、`step` と `transform*` を呼ぶ。返す関数は `handle*`                            |
| `features/<f>/transform.ts`                | 描画のための純粋な計算。export は `transform*` 関数（引数は `@kaidan/core` などの型、戻り値の型注釈が必須）と `*View` 型だけ |
| `features/<f>/datasources/<name>/index.ts` | 端末への保存（AsyncStorage）                                                                                                 |

### 品質の仕組み

- [eslint-plugin-file-contract](https://github.com/ksugawara61/eslint-plugin-file-contract): import の向き、置けるファイル、export の形、ファイル 200 行・関数 40 行（アプリは 60 行）・認知的複雑度 10
- `@kaidan/lint-plugin`: 画面（`index.tsx`・`components/*.tsx`）では `useService` 以外の hook を呼ばない、`const { … } = useService()` 以外の変数を宣言しない、`on*` にブロック本体の関数を渡さない
- [spec-contract](https://github.com/ksugawara61/spec-contract): 各領域の `spec.ts` に Given / When / Then でケースを書き、`test.ts` の `specIt` で 1 ケースずつテストする。テストのないケースがあると `pnpm test` が落ちる

## 開発

```sh
pnpm install
pnpm lint        # oxlint + file-contract
pnpm fmt         # oxfmt
pnpm typecheck
pnpm test        # vitest + spec-contract
```

アプリを動かす:

```sh
pnpm --filter @kaidan/mobile start   # Expo Go か development build で開く
pnpm --filter @kaidan/mobile ios     # ローカルで iOS の development build を作る（Xcode が必要）
pnpm --filter @kaidan/mobile web     # ブラウザで開く
pnpm --filter @kaidan/mobile build:web  # dist/ に静的ファイルを書き出す
```

web では Skia を CanvasKit（WASM）で描く。`index.web.ts` が `canvaskit.wasm` を読んでからアプリを読み込み、`web` と `build:web` は先に `setup-skia-web` で `canvaskit.wasm` を `public/` にコピーする（git には入れない）。セーブは AsyncStorage がブラウザの localStorage に保存する。

main に入るたびに `.github/workflows/pages.yml` が web 版を GitHub Pages（`https://ksugawara61.github.io/kaidan/`）に置く。サブパスで動かすため、書き出し時に `EXPO_PUBLIC_BASE_URL=/kaidan` を渡している（`app.config.js` と `index.web.ts` が読む）。

## 遊び方

- スワイプ（ブラウザではマウスのドラッグ）: 上下左右に 1 マス移動。敵がいる方向なら攻撃
- タップ（ブラウザではクリック）: その場で 1 ターン待つ
- 階段（黄色）の上で「階段を降りる」: 次の階へ（体力が少し回復）
- 10 ターンごとに体力が 1 回復する。力尽きたら「はじめから」

## 素材

- キャラクターの絵: [Kenney「Tiny Dungeon」](https://kenney.nl/assets/tiny-dungeon)（CC0）。`apps/mobile/assets/sprites/` に `tilemap_packed.png` とライセンスを同梱している
