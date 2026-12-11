# nysopua.dev

Astro で作る静的なブログ。記事は private リポジトリ `notes` の Markdown から読む。公開されるのは frontmatter に `publish: true` を書いたノートだけ。

```sh
pnpm install
pnpm dev     # 開発サーバ(非公開ノートも「非公開」の印付きで表示する)
pnpm build   # dist/ に静的ファイルを書き出す
pnpm check   # astro check
pnpm test    # src/lib の純粋な関数を node:test で確かめる
pnpm check:boundary  # 非公開ノートが dist に出ないこと、不正な frontmatter でビルドが落ちることを確かめる
pnpm check:js-budget    # dist の各ページが読み込む JS のバイト数を scripts/js-budget.ts の予算と比べる
pnpm check:lighthouse   # lighthouserc.json の 3 ページを Lighthouse で 3 回ずつ測り、スコアを確かめる
```

ノートの置き場所は環境変数 `NOTES_DIR` で決まる。既定値は `../notes`。

ノートの frontmatter は `title`、`date`(`YYYY-MM-DD` かオフセット付きの ISO 日時)、`tags`、`publish` の 4 つ。ファイル名が slug になる。値の型が違うか、ほかのキーがあるとビルドが落ちる。

`dist/` はそのまま Cloudflare Pages に置ける。

## 動かせるコードブロック

ノートのコードフェンスに `sandbox` と React のバージョンを書くと、記事の中でそのコードを編集して動かせる。

````md
```jsx sandbox react="17.0.1" title="src/App.js"
import React from 'react';
export default function App() { ... }
```
````

- 言語は `js` か `jsx`。`react` は正確なバージョン、`title` はファイル名。どれかが欠けているか、コードがコンパイルできないとビルドが落ちる。
- コードは `export default` でコンポーネントを書き出す。
- 使う React は、`package.json` に `"react-19.3.1": "npm:react@19.3.1"` と `"react-dom-19.3.1": "npm:react-dom@19.3.1"` の形で入れておく。ビルドがそれを esbuild で1ファイルに束ねて `/sandbox/react-<version>.js` に書き出す。CDN からは読まない。
- 読み込めるのは `react`、`react/jsx-runtime`、`react-dom` と、React 18 以降では `react-dom/client`。
- ノートのコードはビルド時に Sucrase でコンパイルしておく。読者が編集したコードを動かすときだけ、ブラウザで Sucrase を読み込む。
- コードは `sandbox="allow-scripts allow-forms"` の iframe で動き、このサイトの DOM、Cookie、ストレージには触れない。iframe の CSP は、React のファイル以外の通信と、フォームの実際の送信をすべて止める。`allow-forms` は React 19 のフォームの action を動かすために要る。`allow-same-origin` は足さないこと。足すと、iframe の中のコードが自分の sandbox を外せる。
- 読者が書いたコードを URL などで共有する機能は付けていない。付けると、他人が書いたコードを読者のブラウザで動かせるようになるので、足す前に安全性を見直す。

## CI

`.github/workflows/ci.yml` は push と pull request のたびに、`notes` を `./notes` に checkout して上のコマンドを順に実行する。予算は全ページ 0 バイトが既定で、JS を足すページには `scripts/js-budget.ts` に上限と理由を書く。`main` への push では、すべてのチェックが通った `dist/` を Cloudflare Pages の `nysopua-blog` プロジェクトにデプロイする。

リポジトリに必要な secrets:

- `NOTES_DEPLOY_KEY`: `notes` リポジトリの read-only deploy key の秘密鍵
- `CLOUDFLARE_API_TOKEN`: Cloudflare Pages の Edit 権限を持つ API トークン
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare のアカウント ID
