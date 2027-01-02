# VRT

書き出した Storybook（`storybook-static/`）のストーリーを Playwright で 1 つずつ撮り、ベースラインと比べる。

- `global-setup.ts`: Storybook の `index.json` から撮るストーリーを集め、`.stories.json` に書く
- `storybook.spec.ts`: ストーリーごとに test を作る。`NARROW` に挙げたストーリーは、狭い iPhone の幅（320・375）でも撮る（`<story id>--w<幅>.png`。ボタンを押してから撮ることもできる）。描き終わり・画像とフォントの読み込みを待ってから `toHaveScreenshot` で比べる。差分があれば撮影結果を `vrt-actuals/` にベースラインと同じ並びで置く（CI はこれを artifact にし、PR の `/va` がそのままコミットする）
- `stories.ts`: ストーリー一覧の取得と、ベースラインの置き場所（`stories.tsx` の隣の `__screenshots__/<story id>.png`）

フォントや描画が環境で変わるので、撮影はリポジトリのルートから Playwright の公式イメージ（`Dockerfile.vrt`）の中で行う。

```sh
pnpm vrt:docker          # 比べる
pnpm vrt:docker:update   # 撮り直してベースラインを書き換える
```

`@playwright/test` の版を上げるときは、`Dockerfile.vrt` のイメージの版もそろえ、ベースラインを撮り直す。
