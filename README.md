# kaidan

iOS 向けのターン制ローグライク。8 方向に 1 マスずつ歩いて敵を倒し、階段で下の階へ進む。

## これからの計画

トルネコやシレンのような「持ち物で切り抜ける」遊びまでの段階は [docs/roadmap.md](docs/roadmap.md) に書いている。

## 構成

```text
packages/core   ゲームのロジック（純粋な TS、外部依存なし）
apps/mobile     Expo＋three.js（react-three-fiber）のアプリ（描画・操作・保存）
packages/lint-plugin  oxlint の JS プラグイン（画面と useService の規約）
packages/sim    自動プレイ。ボットに何千回も冒険させ、倒れた階と死因を数える
packages/dochu-core  道中（和風の横スクロールアクションの試作）のロジック
apps/dochu      道中の Expo＋react-native-skia のアプリ
```

道中は kaidan とは別の遊び（横スクロールで走る・跳ぶ・斬る・投げる）で、同じリポジトリに 2 つ目のアプリとして置いている。
core の層の分け方・file-contract と spec-contract・`@kaidan/lint-plugin`・DotGothic16 は kaidan と共有する。
詳しくは [apps/dochu/README.md](apps/dochu/README.md)。

ルールはすべて `@kaidan/core` に置き、アプリは描画と入力だけを持つ。
`step(state, action)` が次の状態を返す純粋な関数で、乱数の内部状態も `GameState` に入っているので、

- 同じシードと同じ行動列なら必ず同じ結果になる（`replay`）
- 状態を JSON にすればそのままセーブになる（`serialize` / `deserialize`）
- テストは乱数や時刻をモックせずに書ける

### packages/core のレイヤー

`systems`・`store` は `src/<層>/<領域>/<file>` の深さに固定し、上の層から下の層にだけ依存する（`oxlint.config.ts` の file-contract で強制）。ターン処理（rules）は `domain` の中に、その出来事の持ち主の隣に置く（コロケーション）。

`domain` は親子関係を置き場所で表す。子の領域は親の `sub-domains/` に、いくつかの領域が使う部品は `shared/` に、出来事は持ち主の `rules/` に置く。

```
domain/
  shared/          冒険と工房の両方が使う（material・gear・rng）
  game/            ゲームの状態（types.ts・action.ts）とセーブ（save.ts）
    shared/        冒険の中だけで使う（grid・actor・condition・item・job・dungeon）
    rules/         いくつもの領域にまたがる出来事（turn・combat・throw・skill など）と、状態への書き方（shared）
    sub-domains/
      hero/        （level・hunger）
      bag/         （wear。wear/rules/ に傷みと研ぐ）
      knowledge/   （rules/ に識別と名付け）
      floor/       （rules/ にモンスターハウス）
        sub-domains/
          enemy/   （rules/ に敵の特技）
          boss/    （rules/ に大部屋、rules/fight/ に大技、rules/resist/ に状態異常の効きにくさ）
          shop/    （rules/ に店と品ぞろえ、rules/checkout/ に精算）
          trap/    （rules/ に罠を踏む・探す）
  workshop/        冒険の外の工房
    sub-domains/   stash
```

- 親は自分の子を読める。子は親も兄弟も読めない（兄弟にまたがる処理は親の `rules/` が書く）
- `shared` を読めるのは、それを置いた領域とその子孫だけ（`workshop` は `game/shared` を読めない）
- `shared` から読めるのは、同じ `shared` と、それより上の `shared` だけ
- `shared` には 2 つ以上の領域が使う物だけを、使う領域が全部入るいちばん下の段に置く
- ここまでは `rules/` 以外の約束。`rules/` は `GameState` を受け取るので、`domain` のどこでも・`systems`・ほかの `rules/` を読める。その代わり、`rules/` 以外（`domain` の部品・`systems`）は `rules/` を読めない

`domain` の各領域と `rules/` の各フォルダーは、中心を `index.ts`（domain の型は `types.ts`）に書く。名前の付いたファイル（`enemy/footprint.ts`・`item/defs.ts`・`game/save.ts`・`shop/rules/stock.ts`・`turn/descend.ts` など）はその領域の独自の概念だけで、`oxlint.config.ts` の `DOMAIN_CONCEPTS`・`RULES_CONCEPTS` に 1 つずつ並べたものしか置けない。

`game/rules/shared` には、いくつもの出来事が使う「状態への書き方」（`withLog`・`withEvents`・`setPlayerHp`・`withBoss`）だけを置く。置ける名前は `oxlint.config.ts` の一覧で 1 つずつ許す。

import の `../` は 1 つまで。2 段以上さかのぼる物は、`packages/core/package.json` の `imports` の別名で書く。同じ領域・自分の子・隣の `rules/` のような近くの物は相対パスのまま書く。

| 別名         | 指す場所               |
| ------------ | ---------------------- |
| `#game/`     | `src/domain/game/`     |
| `#shared/`   | `src/domain/shared/`   |
| `#workshop/` | `src/domain/workshop/` |
| `#systems/`  | `src/systems/`         |

遠い物の書き方が 1 つに決まるので、上の約束は深さを数えずに「どの別名から何を読めるか」で lint に書いてある。たとえば子の領域は `#game/shared/` と `#shared/` しか読めないので、`#game/types.ts`（親）や `#game/sub-domains/hero/`（兄弟）はエラーになる。`store` と入口（`src/index.ts`）には別名がないので、`rules/` からは読めない。TypeScript・Metro・Node がそのまま解決するので、tsconfig の `paths` は使わない。

出来事には親子を作らない（1 つの処理をいくつもの領域が使う）。代わりに、`rules/` のフォルダーどうしで import の輪を作らない。ファイル単位では輪でなくても、フォルダーで見て `a → b → a` になれば `@kaidan/lint-plugin` の `kaidan/no-area-cycle` が報告する（別名で書いた import も相対パスと同じ領域へたどる）。`systems` は領域どうしが依存しないので、今の形のまま。

| 層                        | 中身                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `index.ts`                | 公開 API。下の層の値を公開名で export するだけ                                                               |
| `store`                   | 状態を 1 つ持ち、行動をターン処理（`step`）に通して入れ替え、購読側に知らせる                                |
| `domain` の `rules/`      | 1 手ずつのターン処理（プレイヤーの行動 → 敵の手番 → 視界）                                                   |
| `systems`                 | 部屋と通路のマップ生成・シャドウキャスティングの視界・BFS の経路探索                                         |
| `domain`（`rules/` 以外） | 状態の型・シード付き乱数（mulberry32）・座標・敵の能力と階ごとの伸び・レベルと経験値・セーブ（古い版の移行） |

### apps/mobile の role

curio の feature の role と同じ名前で、`oxlint.config.mts` に契約を書いている。

| ファイル                                   | 役割                                                                                                                         |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `src/app.tsx`                              | Provider を並べて画面を置く                                                                                                  |
| `features/<f>/index.tsx`                   | 画面。`./service` から `useService` だけを import し、その結果を部品に渡す                                                   |
| `features/<f>/components/*.tsx`            | props だけで描く部品（HUD・ボタン・8 方向パッド）                                                                            |
| `features/<f>/service.ts`                  | `useService`。状態・hook・ジェスチャーを持ち、`step` と `transform*` を呼ぶ。返す関数は `handle*`                            |
| `features/<f>/transform.ts`                | 描画のための純粋な計算。export は `transform*` 関数（引数は `@kaidan/core` などの型、戻り値の型注釈が必須）と `*View` 型だけ |
| `features/<f>/datasources/<name>/index.ts` | 端末への保存（AsyncStorage）                                                                                                 |
| `features/<f>/stories.tsx`                 | 画面の Storybook。決まった `GameState` をセーブに置いてから画面を描く（VRT もこれを撮る）                                    |
| `features/<f>/sub-features/<name>/`        | 画面の一部（curio の sub-features と同じ）。feature 直下と同じ名前のファイルだけを置き、さらに入れ子にできる                 |
| `shared/features/<name>/`                  | 複数の sub-feature で使う部品（`Sprite`・`TileBox`）。`@/shared/features/<name>` で import する                              |

sub-feature は親から props で値を受け、祖先のファイル（`components` を除く）を import しない。three.js の 3D の盤面の部品も sub-feature で、`useFrame`・ref などの hook は `service.ts` に置く。

### 品質の仕組み

- [eslint-plugin-file-contract](https://github.com/ksugawara61/eslint-plugin-file-contract): import の向き、置けるファイル、export の形、ファイル 200 行・関数 40 行（アプリは 60 行）・認知的複雑度 10
- `@kaidan/lint-plugin`: 画面（`index.tsx`・`components/*.tsx`）では `useService` 以外の hook を呼ばない、`const { … } = useService()` 以外の変数を宣言しない、`on*` にブロック本体の関数を渡さない。sub-feature の名前に親の名前を繰り返さない、`index.tsx` からは component を 1 つだけ export する（curio と同じ）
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

盤面は three.js で描く。web はブラウザの WebGL、iOS は expo-gl を使う（expo-gl はネイティブのモジュールなので、足したあとは開発ビルドを作り直す）。セーブは AsyncStorage がブラウザの localStorage に保存する。

main に入るたびに `.github/workflows/pages.yml` が web 版を GitHub Pages（`https://ksugawara61.github.io/kaidan/`）に置く。サブパスで動かすため、書き出し時に `EXPO_PUBLIC_BASE_URL=/kaidan` を渡している（`app.config.js` が読む）。

## 自動プレイ

```sh
pnpm --filter @kaidan/sim sim -- --runs 1000 --from 1   # シード 1〜1000 で冒険させ、結果を Markdown で出す
```

ボットは隣の敵を殴り、階段が見えていれば降り、そうでなければまだ見ていない所へ歩く。数値を変える PR では、前後の結果を本文に貼って難しさの変わり方を比べる。
`pnpm test` でも 30 シードを回し、手詰まりにならないことと、どの手のあとでも不変条件（HP が最大を超えない、敵が壁や他のキャラと重ならない など）が破れないことを確かめる。

## Storybook と VRT

```sh
pnpm --filter @kaidan/mobile storybook        # http://localhost:6006
pnpm --filter @kaidan/mobile storybook:build  # storybook-static/ に書き出す
pnpm vrt:docker          # コンテナの中で Storybook を書き出し、ストーリーを撮ってベースラインと比べる
pnpm vrt:docker:update   # 撮り直してベースラインを書き換える
```

- Storybook は `@storybook/react-native-web-vite`。`.storybook/preview.tsx` がアプリのルートと同じ Provider で包む
- ストーリーは feature ごとの `stories.tsx`。画面は `useService` がセーブを読んで始めるので、ストーリーの `loaders` で決まった状態を保存してから描く
- VRT は Playwright で、書き出した Storybook のストーリーを 1 つずつ撮る（`apps/mobile/vrt/`）。ベースラインは `stories.tsx` の隣の `__screenshots__/<story id>.png`。`no-vrt` タグのストーリーは撮らない
- フォントや描画が環境で変わるので、撮影は Playwright の公式イメージ（`Dockerfile.vrt`）の中で行う。CI も手元も同じイメージを使う（Mac では `linux/amd64` で動かす）

### PR の流れ

1. PR を出すと `storybook.yml` が Storybook を書き出し、コンテナで VRT を撮る。差分があると失敗する
2. 同じリポジトリのブランチの PR なら、`preview.yml` が Storybook と VRT のレポートを GitHub Pages に置き、PR にコメントで URL を書く
   - Storybook: `https://ksugawara61.github.io/kaidan/pr/<番号>/storybook/`
   - VRT レポート: `https://ksugawara61.github.io/kaidan/pr/<番号>/vrt/`
3. 意図した差分なら、PR に `/va` とコメントする。`vrt-approve.yml` が撮影結果をそのままベースラインとしてコミットし、CI と VRT を動かし直す
4. PR を閉じると `preview-cleanup.yml` が preview を消す

main の Storybook は `https://ksugawara61.github.io/kaidan/storybook/` に置く。

### GitHub Pages の置き方

Pages の Source は「GitHub Actions」のまま、ゲームと preview を 1 つのサイトに同居させる。中身は `gh-pages` ブランチに 1 コミットだけで持つ。

| パス                             | 中身              | 書く workflow                        |
| -------------------------------- | ----------------- | ------------------------------------ |
| `/`                              | ゲームの web 版   | `pages.yml`（main への push）        |
| `/storybook/`                    | main の Storybook | `preview.yml`                        |
| `/pr/<番号>/storybook/`・`/vrt/` | PR の preview     | `preview.yml`・`preview-cleanup.yml` |

各 workflow は `.github/scripts/pages-branch.sh` で `gh-pages` の自分の場所だけを書き換え、`pages-deploy.yml` が `gh-pages` の中身をまるごとデプロイする。

fork からの PR では、Storybook / VRT は読み取りの権限だけで動き、preview は出さない（外のコードを github.io の同じオリジンで動かさないため）。preview の公開・`/va` のコミットは main の定義で動く workflow（`workflow_run`・`issue_comment`）が行い、PR のコードは動かさない。

## 遊び方

- スワイプ（ブラウザではマウスのドラッグ）: 上下左右に 1 マス移動。敵がいる方向なら攻撃
- タップ（ブラウザではクリック）: その場で 1 ターン待つ
- 階段（黄色）の上で「階段を降りる」: 次の階へ（体力が少し回復）
- 10 ターンごとに体力が 1 回復する。力尽きたら「はじめから」
- 薬・石板は冒険ごとに見た目の名前（「赤い小瓶」など）で出て、使うか識別の石板を読むまで本当の名前が分からない
- 武器・盾はダンジョンに落ちておらず、職業ごとの初期装備（工房で作ったものを持ち込めばそれ）で戦う。武器は当てるたび、盾は受けるたびに傷み、元の強さの半分まで下がる（「剣-1」のように出る）。拾った砥石で研ぐと元に戻るが、5 ターン動けず、敵が隣にいると研げない

## 素材

- プレイヤー・敵・床に置く物の絵: 自作のドット絵。`apps/mobile/scripts/{hero,enemy,item}-sprites.mjs` が体の部品を決まった形で組み合わせて `apps/mobile/assets/sprites/` に描き出す（共通の道具は `pixel-art.mjs`）。絵を変えたらスクリプトを流し直す
- 文字: [DotGothic16](https://github.com/fontworks-fonts/DotGothic16)（SIL Open Font License 1.1）。ゲームで使う文字だけに絞ったもの（`apps/mobile/scripts/font-subset.py`）とライセンスを `apps/mobile/assets/fonts/` に同梱している。新しい文字（道具の名前など）を足したらスクリプトを流し直す
- ステータスの枠・バー・ボタン: 絵を使わず View の枠線と色の段で描いている（`apps/mobile/src/features/dungeon/components/`）
