# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## コマンド

- `npm run dev` — 開発サーバー（http://localhost:3000）
- `npm run build` — 本番ビルド
- `npm run lint` — ESLint（flat config: `eslint.config.mjs`）
- `npm test` — Vitest を監視モードで起動
- `npx vitest run` — 全テストを1回だけ実行
- `npx vitest run src/__tests__/page.test.tsx` — 単一ファイルのみ実行
- `npx vitest run -t "テスト名"` — テスト名で絞り込み

## 構成

- Next.js 16（App Router）+ React 19 + TypeScript。ソースは `src/app/` 配下、`@/*` は `./src/*` を指す。
- 学習データと異なる API が多いため、実装前に `node_modules/next/dist/docs/`（App Router は `app/` 配下）の該当ガイドを確認すること。
- `next.config.ts` で `cacheComponents` と `partialPrefetching` が有効。データ取得やキャッシュの書き方はこれらを前提にする。
- Tailwind CSS v4 は PostCSS ではなく、Turbopack のローダー（`@tailwindcss/turbopack`）経由で `*.css` に適用される。テーマ変数は `src/app/globals.css` の `@theme inline` で定義。
- ページやレイアウトの props には、Next.js が生成するグローバル型（例: `LayoutProps<"/">`）を使う。

## テスト

- Vitest + React Testing Library、環境は jsdom（`vitest.config.mts`）。テストは `src/__tests__/` に置く。
- パスエイリアスは Vite 標準の `resolve.tsconfigPaths: true` で解決している（`vite-tsconfig-paths` プラグインは使わない）。
- Vitest は `async` Server Components をサポートしない。それらと App Router のナビゲーションは E2E テストの対象になる。
