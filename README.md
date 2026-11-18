# nysopua.dev

Astro で作る静的なブログ。記事は private リポジトリ `notes` の Markdown から読む。公開されるのは frontmatter に `publish: true` を書いたノートだけ。

```sh
pnpm install
pnpm dev     # 開発サーバ
pnpm build   # dist/ に静的ファイルを書き出す
pnpm check   # astro check
pnpm check:boundary  # 非公開ノートが dist に出ないこと、不正な frontmatter でビルドが落ちることを確かめる
```

ノートの置き場所は環境変数 `NOTES_DIR` で決まる。既定値は `../notes`。

ノートの frontmatter は `title`、`date`(`YYYY-MM-DD` かオフセット付きの ISO 日時)、`tags`、`publish` の 4 つ。ファイル名が slug になる。値の型が違うか、ほかのキーがあるとビルドが落ちる。

`dist/` はそのまま Cloudflare Pages に置ける。
