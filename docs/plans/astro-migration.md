# Qwik + Notion から Astro + Markdown への移行計画

> 状況 (2026-11-19): PR0〜PR3 と PR5 は完了し、CI は緑。PR4 は保留。PR6 とデプロイは未着手。

## 何が変わるか

- 記事の原本を Notion から Markdown ファイルに移す。ファイルは private リポジトリ `notes` に置く。
- サイトを Qwik の SSR/SSG から Astro の完全静的出力に移す。`blog` リポジトリは public にする。
- 公開されるのは frontmatter に `publish: true` を書いたノートだけ。何も書かなければ非公開。
- 記事ページの JS 0 KB と Lighthouse のスコアを CI で強制する。

## 着手前に分かっている事実(2026-11-18 実測)

- Notion DB の記事は 6 本。プロパティは `Title, Slug, Tags, Status, PublishedAt, Excerpt, 作成日時`。
- ブロックの内訳: paragraph 248、code 47、heading_2 37、divider 27、heading_3 19、bulleted 15、table 6、quote 4、numbered 4、heading_1 3。
- `block-converter.ts` に table のスキーマがない。現行サイトでは表 6 個が表示されていない可能性が高い(推測、PR0 で確認する)。
- クライアント側で動いているのは `layout.tsx` のローディングバー(`useLocation().isNavigating`)だけ。

## PR の順序と依存関係

```
PR0 ベースライン計測 ─┐
PR1 Notion → Markdown 書き出し ─┤
                      └→ PR2 Astro 骨組み + Qwik 削除 → PR3 デザイン移植 → PR4 wikilink プラグイン
                                                     └→ PR5 CI ゲート + デプロイ → PR6 View Transitions
```

- PR0 と PR1 は互いに独立していて、どちらも trunk から切る。
- PR2 は PR1 の出力(`notes`)を前提にする。
- PR3、PR4、PR5 は PR2 の後。PR4 と PR5 は互いに独立。
- PR6 は PR3 と PR5 の後。演出が入るので、マージ前にオペレーターのレビューを待つ。

## PR0 ベースライン計測

- [ ] 依存: なし
- [ ] 触るファイル: `docs/plans/baseline.md` のみ
- [ ] 変更: 現行サイトをビルドし、記事ページ 1 本の JS 転送量、HTML サイズ、Lighthouse 4 項目を記録する。表が描画されているかも見る
- [ ] 見える結果: 比較の起点になる数字の表
- [ ] 検証: 同じ計測を 3 回行い、ばらつきを併記する

## PR1 Notion → Markdown 書き出し

- [ ] 依存: なし
- [ ] 触るファイル: `scripts/export-notion.ts`(使い捨て)、出力先 `../notes/*.md`
- [ ] 変更: 全ページを Markdown に変換する。`Status = Published` を `publish: true` に対応させる。table、divider、code の言語も変換する
- [ ] 見える結果: `../notes` に 6 ファイル
- [ ] 検証(unit): 変換後の Markdown を再パースし、見出し、コードブロック、表の数がブロック内訳と一致することをスクリプトで確認する
- [ ] 検証(live): 6 本すべてを目視で Notion と突き合わせる

## PR2 Astro 骨組みと Qwik の削除

- [ ] 依存: PR1
- [ ] 触るファイル: `src/` 全体を置き換え、`package.json`、`astro.config.ts`、`src/content.config.ts`。Notion アダプタ、ports、use-cases、`server/`、vanilla-extract、`@notionhq/client` を削除する
- [ ] 変更: `NOTES_DIR`(既定値 `../notes`)から読む Content Collection を作る。スキーマは `{ title, date, tags, publish, slug? }`。一覧ページと記事ページを作る。デザインはまだ入れない
- [ ] 見える結果: `pnpm build` で `dist/blog/<slug>/index.html` が公開記事の数だけ生成される
- [ ] 検証(unit): スキーマの境界テスト(不正な frontmatter でビルドが落ちること)
- [ ] 検証(live): 非公開のフィクスチャノートを 1 本置いてビルドし、`rg <固有文字列> dist` が 0 件になること
- [ ] 検証(perf): 記事ページの JS が 0 バイト(PR0 の値と比べる)

## PR3 デザイン移植

- [ ] 依存: PR2
- [ ] 触るファイル: `src/styles/global.css`、`src/components/*.astro`、`src/layouts/*.astro`、`shiki-theme.json`
- [ ] 変更: `tokens.css.ts` を `:root` の CSS 変数に移す。ヘッダー、フッター、記事の組版(`palt`、`word-break: auto-phrase`)を作る。ネオン配色から shiki のテーマを作り、diff、行ハイライト、ファイル名の transformer を入れる
- [ ] 見える結果: 現行サイトと同じ方向性の見た目
- [ ] 検証(live): 一覧ページと記事 1 本を、現行サイトと新サイトでスクリーンショットに撮り並べる。幅は 375px と 1280px

## PR4 wikilink プラグイン(保留)

2026-11-18 時点で `notes` に `[[` は 0 件。ノートで使い始めた時点で着手する。

- [ ] 依存: PR2
- [ ] 触るファイル: `src/lib/remark-wikilink.ts`、テスト、`astro.config.ts`
- [ ] 変更: `[[slug]]` を解決する。リンク先が非公開ならプレーンなテキストにする。バックリンクの一覧を生成する
- [ ] 検証(unit): 公開ノートへのリンク、非公開ノートへのリンク、存在しない slug(ビルドエラーにする)の 3 ケース
- [ ] 検証(live): ビルド済み HTML に、非公開ノートの slug が href として現れないこと

## PR5 CI ゲートとデプロイ

- [ ] 依存: PR2、GitHub に `blog`(public)と `notes`(private)を作ること
- [ ] 触るファイル: `.github/workflows/deploy.yml`、`lighthouserc.json`、`scripts/check-js-budget.ts`
- [ ] 変更: 2 つのリポジトリを checkout して build する。JS 予算(記事ページ 0 バイト、コピーボタンを入れたら上限を明記する)と Lighthouse 100 をゲートにする。`wrangler pages deploy` でデプロイする
- [ ] 検証(live): 予算を超える変更を入れたブランチで CI が落ちることを確認する
- [ ] 本番デプロイと DNS の切り替えは、オペレーターの明示的な許可を得てから行う

## PR6 View Transitions による CRT 演出

- [ ] 依存: PR3、PR5
- [ ] 変更: ページ遷移時の CRT 風切り替え演出。`prefers-reduced-motion` が有効なら演出しない。現行のローディングバーの役割はこれで置き換える
- [ ] 検証(live): 通常設定と reduced-motion の両方で遷移を録画する
- [ ] 検証(perf): PR5 の JS 予算に収まっていること
- [ ] マージ前にオペレーターのレビューを受ける

## まだ証明されていないこと

- `word-break: auto-phrase` は Chromium 系のブラウザでしか効かない。Safari と Firefox では通常の改行になる。
- Notion の表とコードブロックの言語指定を、手作業なしで Markdown に変換できるか。PR1 で判明する。
