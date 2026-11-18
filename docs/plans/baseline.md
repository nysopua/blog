# 現行サイトのベースライン(2026-11-18 計測)

移行計画 PR0 の記録。後続の PR はこの表の数字と比べる。対象は commit `8d57efc` の Qwik + Notion 版。

## 主な数字

すべて実測。各ページ 3 回計測し、一覧と記事を交互に回した。

| 項目 | `/blog/` | `/blog/event-sourcing/` | 3 回の幅 |
| --- | --- | --- | --- |
| Lighthouse performance | 85, 86, 86 | 85, 85, 85 | 一覧で 1 点 |
| Lighthouse accessibility | 90, 90, 90 | 92, 92, 92 | なし |
| Lighthouse best-practices | 100, 100, 100 | 100, 100, 100 | なし |
| Lighthouse SEO | 100, 100, 100 | 100, 100, 100 | なし |
| LCP(Lighthouse の模擬値) | 4,062 から 4,063 ms | 4,209 から 4,211 ms | 2 ms |
| TBT | 0 ms | 0 ms | なし |
| 外部 JS のファイル数 | 17 | 16 | なし |
| 外部 JS の転送量(gzip) | 45,527 B | 44,442 B | なし |
| 外部 JS の展開後サイズ | 84,885 B | 84,352 B | なし |
| HTML の転送量(gzip) | 3,752 B | 17,297 から 17,301 B | 4 B |
| HTML の展開後サイズ | 11,021 から 11,023 B | 99,009 から 99,011 B | 2 B |
| ページ全体の転送量 | 425,956 B | 426,868 から 426,872 B | 4 B |
| うちフォント(18 ファイル) | 354,595 B | 354,595 B | なし |

手順を確かめるため、文書のスクリプトでもう 1 回計測した。バイト数は上の表と同じだった。performance は一覧 87、記事 88。LCP は一覧 3,918 ms、記事 3,759 ms。スコアは計測の回によって 3 点ほど動く。1 点から 3 点の差は誤差として扱う。

HTML の中身は `curl` で取得した HTML 1 回分を数えた。

| 項目 | `/blog/` | `/blog/event-sourcing/` |
| --- | --- | --- |
| インラインの実行される script | 859 B | 894 B |
| `<script type="qwik/json">` の状態データ | 2,703 B | 48,211 B |

記事ページの HTML 99 KB のうち 48 KB は `qwik/json` だ。`routeLoader$` が記事本文の HTML を文字列で返すので、本文が HTML に 2 回入る。

## JS がいつ読み込まれるか

ページの `load` の後、操作せずに 10 秒待って script の応答を数えた(`postload.mjs`、各 3 回)。

- 合計のファイル数と転送量は、3 回とも Lighthouse の値と一致した。
- `load` の前に届くのは 1 本か 3 本。残りの 13 本から 16 本は `load` の後に届く。前後の割り振りは回ごとに変わる。合計は変わらない。
- 後から届くのは Qwik の preloader が取りに行く `q-*.js` のチャンクだ。
- 操作で初めて読み込まれるチャンクは測っていない。

PR2 以降で「記事ページの JS 0 バイト」と比べる値は、記事ページの 16 ファイル、44,442 B(gzip)とする。

## performance が 100 にならない理由

- 減点の大半は LCP だ。LCP は一覧で 4.1 秒、記事で 4.2 秒(模擬値)。一覧は Speed Index 3.7 秒でも減点される。TBT と CLS は 0。
- LCP の内訳の大半は render delay だ。一覧で 2.0 秒、記事で 3.0 秒。LCP 要素は一覧が `<h1>`、記事がコードブロックの `<pre class="shiki">`。
- 転送量の 83% はフォントだ。HTML の `<link rel="preload" as="font">` が 18 本あり、cyrillic、greek、vietnamese のサブセットと Orbitron の woff も読み込む。
- render delay の原因がフォントだという点は推測で、トレースでは確かめていない。
- accessibility の減点は両ページとも `color-contrast` だけだ。

## Notion の表は表示されていない

DB の全ページを Notion API で調べた。表を含むのは 2 ページで、表は合計 6 個ある。

| 記事 | Status | Slug | 表の数 | 現行サイトでの扱い |
| --- | --- | --- | --- | --- |
| イベントソーシング | Published | `event-sourcing` | 2 | 表が消える |
| TypeScript: ジェネリクスと discriminated union、どちらで型を分岐させるか | Published | 空 | 4 | 記事ごと表示されない |
| Drizzle の $inferSelect をドメイン型だと思うな | Published | `drizzle-types-not-domain-model` | 0 | 対象外 |
| ほか 3 本 | Draft | | 0 | 対象外 |

`/blog/event-sourcing/` の HTML を調べた結果は次のとおり。

- `<table` は 0 件。表のセルにある「役割」という文字列も 0 件。
- 表の前後のブロックが直接つながる。1 個目の表の位置は `…構成されている。</p>\n<p>これだけだ。…` になる。2 個目の位置は `使い分け</h3>\n<p>fold は…` になる。
- 原因は 2 つある。`block-converter.ts` の `getBlockContent` は `table` に一致するスキーマがなく、空文字列を返す。`repository.ts` の `fetchBlocks` はページ直下のブロックしか取らないので、行の `table_row` を一度も取得しない。

ジェネリクスの記事は Status が Published だが Slug が空だ。`/blog/` の一覧に出ず、URL もない。移行計画にある「記事 6 本」は Draft 3 本を含む数で、公開されている記事は 2 本だけだ。

## 計測の条件

- マシン: macOS、10 コア。計測中の load average は 4.7 から 6.2。Lighthouse は模擬スロットリングなので、スコアへの影響は小さい。
- ブラウザ: Google Chrome 157.0.8103.79、headless。
- Lighthouse 12.8.2。既定の mobile 設定(画面幅 412 px、`throttlingMethod: simulate`)。
- サーバ: `vite preview`(Node 22.23.5 上の SSR)。gzip で返す。本番の Cloudflare は brotli で返すので、本番の転送量はこの表より小さい可能性がある(推測)。
- 計測した JS は `pnpm build.client` の出力だ。`pnpm build`(`qwik build`)も同じ手順でクライアントを作る。エントリのファイル名は両方とも `q-naDMFAHy.js` だった。

### `vite preview` を使った理由

次の 3 つを試し、どれも記事を表示できなかった。

1. `pnpm build` の静的出力は `dist/404.html` だけだった。`SSG: Found 2 published posts` と出るが、記事の HTML は書き出されない。`NOTION_*` を環境変数に入れても同じだった。原因は調べていない。
2. `pnpm serve` は `_worker.js` のビルドで落ちる。`src/lib/server/ssg.ts` が import する `fs` と `path` を解決できない(`Could not resolve "fs"`)。
3. `--compatibility-date=2025-01-01` を足すと wrangler は起動する。しかし Notion の取得が `Illegal invocation: function called with incorrect this reference` で失敗し、`/blog/` は記事 0 件になる。本番の Cloudflare Pages でも同じことが起きる可能性がある(推測、本番は確かめていない)。

## 計測をやり直す手順

リポジトリのルートで実行する。`.env` に `NOTION_TOKEN` と `NOTION_DATABASE_ID` が必要だ。

```sh
pnpm install --frozen-lockfile
pnpm build.client
pnpm build.preview
node --env-file=.env node_modules/vite/bin/vite.js preview --port 4173 --strictPort &

S=$(mktemp -d)
mkdir "$S/lh"
(cd "$S/lh" && npm init -y && npm i lighthouse@12.8.2 puppeteer-core@23.11.1)
# 下の 4 つのスクリプトを $S に保存する
bash "$S/measure.sh" "$S" 3
node "$S/summarize.mjs" "$S"/runs/*.json
cat "$S/runs/postload.jsonl"

curl -s http://localhost:4173/blog/event-sourcing/ | grep -c '<table'
node --env-file=.env "$S/tables.mjs" "$PWD"
```

`measure.sh` は一覧と記事を交互に計測する。Lighthouse の後に `postload.mjs` を走らせる。

```sh
#!/bin/bash
# Usage: measure.sh <scratch-dir> <runs>
set -eu
S=$1
N=${2:-3}
BASE=http://localhost:4173
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p "$S/runs"
for i in $(seq 1 "$N"); do
  for p in blog blog/event-sourcing; do
    name=$(echo "$p" | tr / _)
    "$S/lh/node_modules/.bin/lighthouse" "$BASE/$p/" --quiet --output=json \
      --output-path="$S/runs/$name-$i.json" --chrome-flags="--headless=new" \
      --only-categories=performance,accessibility,best-practices,seo
    node "$S/postload.mjs" "$S/lh" "$BASE/$p/" 10000 >> "$S/runs/postload.jsonl"
  done
done
```

`summarize.mjs` は Lighthouse の JSON 1 つにつき 1 行を出す。

```js
// Usage: node summarize.mjs <lighthouse-json>...
import { readFileSync } from 'node:fs';

for (const path of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(path, 'utf8'));
  const reqs = r.audits['network-requests'].details.items;
  const js = reqs.filter((q) => q.resourceType === 'Script');
  const doc = reqs.find((q) => q.resourceType === 'Document');
  const failed = reqs.filter((q) => q.statusCode >= 400 || q.statusCode === -1);
  const sum = (xs, k) => xs.reduce((n, q) => n + (q[k] ?? 0), 0);
  const score = (k) => Math.round(r.categories[k].score * 100);
  console.log(JSON.stringify({
    file: path.split('/').pop(),
    url: r.finalDisplayedUrl,
    runtimeError: r.runtimeError?.code ?? null,
    perf: score('performance'),
    a11y: score('accessibility'),
    bp: score('best-practices'),
    seo: score('seo'),
    lcpMs: Math.round(r.audits['largest-contentful-paint'].numericValue),
    tbtMs: Math.round(r.audits['total-blocking-time'].numericValue),
    jsCount: js.length,
    jsTransfer: sum(js, 'transferSize'),
    jsResource: sum(js, 'resourceSize'),
    htmlTransfer: doc?.transferSize,
    htmlResource: doc?.resourceSize,
    totalTransfer: sum(reqs, 'transferSize'),
    requests: reqs.length,
    failed: failed.map((q) => `${q.statusCode} ${q.url}`),
    js: js.map((q) => `${q.url.split('/').pop()}:${q.transferSize}`),
  }));
}
```

`postload.mjs` は `load` の後 10 秒、操作せずに待つ。script の応答を `load` の前と後に分けて数える。

```js
// Usage: node postload.mjs <lh-dir> <url> <idle-ms>
import { createRequire } from 'node:module';
const [lhDir, url, idle = '10000'] = process.argv.slice(2);
const puppeteer = createRequire(`${lhDir}/package.json`)('puppeteer-core');

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH,
  headless: true,
});
const page = await browser.newPage();
const cdp = await page.createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

const reqs = new Map();
let loaded = false;
cdp.on('Network.responseReceived', (e) => {
  reqs.set(e.requestId, { url: e.response.url, type: e.type, status: e.response.status, afterLoad: loaded });
});
cdp.on('Network.loadingFinished', (e) => {
  const q = reqs.get(e.requestId);
  if (q) q.bytes = e.encodedDataLength;
});

await page.goto(url, { waitUntil: 'load' });
loaded = true;
await new Promise((r) => setTimeout(r, Number(idle)));
await browser.close();

const js = [...reqs.values()].filter((q) => q.type === 'Script');
const sum = (xs) => xs.reduce((n, q) => n + (q.bytes ?? 0), 0);
const before = js.filter((q) => !q.afterLoad);
const after = js.filter((q) => q.afterLoad);
console.log(JSON.stringify({
  url,
  jsBeforeLoad: { count: before.length, bytes: sum(before) },
  jsAfterLoad: { count: after.length, bytes: sum(after), files: after.map((q) => q.url.split('/').pop()) },
  non200: [...reqs.values()].filter((q) => q.status !== 200).map((q) => `${q.status} ${q.url}`),
}));
```

`tables.mjs` は DB の全ページについて、Status、Slug、直下の `table` ブロックと 1 行目のセルを出す。

```js
// Usage: node --env-file=<repo>/.env tables.mjs <repo>
import { createRequire } from 'node:module';
const repo = process.argv[2];
const { Client } = createRequire(`${repo}/package.json`)('@notionhq/client');
const client = new Client({ auth: process.env.NOTION_TOKEN });

const db = await client.databases.retrieve({ database_id: process.env.NOTION_DATABASE_ID });
const dsId = db.data_sources?.[0]?.id ?? process.env.NOTION_DATABASE_ID;
const pages = (await client.dataSources.query({ data_source_id: dsId })).results;

const listAll = async (id) => {
  const out = [];
  let cursor;
  do {
    const r = await client.blocks.children.list({ block_id: id, start_cursor: cursor });
    out.push(...r.results);
    cursor = r.next_cursor ?? undefined;
  } while (cursor);
  return out;
};
const text = (rt) => rt.map((t) => t.plain_text).join('');

for (const p of pages) {
  const slug = text(p.properties.Slug?.rich_text ?? []);
  const status = p.properties.Status?.status?.name ?? p.properties.Status?.select?.name;
  const blocks = await listAll(p.id);
  const tables = blocks.filter((b) => b.type === 'table');
  const rows = [];
  for (const t of tables) {
    const tr = await listAll(t.id);
    rows.push({ width: t.table.table_width, rows: tr.length, firstRow: tr[0]?.table_row.cells.map(text) });
  }
  const title = text(Object.values(p.properties).find((x) => x.type === 'title')?.title ?? []);
  console.log(JSON.stringify({ title, slug, status, blocks: blocks.length, tables: rows }));
}
```

## 測っていないこと

- 本番 `nysopua.dev` の数字。
- 操作で初めて読み込まれる JS。
- brotli で返したときの転送量。
- 静的出力が `404.html` だけになる原因。
