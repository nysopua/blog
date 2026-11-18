# nysopua.dev

Astro で作る静的なブログ。記事は private リポジトリ `notes` の Markdown から読む。公開されるのは frontmatter に `publish: true` を書いたノートだけ。

```sh
pnpm install
pnpm dev     # 開発サーバ(非公開ノートも「非公開」の印付きで表示する)
pnpm build   # dist/ に静的ファイルを書き出す
pnpm check   # astro check
pnpm check:boundary  # 非公開ノートが dist に出ないこと、不正な frontmatter でビルドが落ちることを確かめる
pnpm check:js-budget    # dist の各ページが読み込む JS のバイト数を scripts/js-budget.ts の予算と比べる
pnpm check:lighthouse   # lighthouserc.json の 3 ページを Lighthouse で 3 回ずつ測り、スコアを確かめる
```

ノートの置き場所は環境変数 `NOTES_DIR` で決まる。既定値は `../notes`。

ノートの frontmatter は `title`、`date`(`YYYY-MM-DD` かオフセット付きの ISO 日時)、`tags`、`publish` の 4 つ。ファイル名が slug になる。値の型が違うか、ほかのキーがあるとビルドが落ちる。

`dist/` はそのまま Cloudflare Pages に置ける。

## CI

`.github/workflows/ci.yml` は push と pull request のたびに、`notes` を `./notes` に checkout して上のコマンドを順に実行する。予算は全ページ 0 バイトが既定で、JS を足すページには `scripts/js-budget.ts` に上限と理由を書く。`main` への push では、すべてのチェックが通った `dist/` を Cloudflare Pages の `nysopua-blog` プロジェクトにデプロイする。

リポジトリに必要な secrets:

- `NOTES_DEPLOY_KEY`: `notes` リポジトリの read-only deploy key の秘密鍵
- `CLOUDFLARE_API_TOKEN`: Cloudflare Pages の Edit 権限を持つ API トークン
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare のアカウント ID
