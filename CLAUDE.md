# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 概要

タスクをカンバン形式で管理する Web アプリケーション。現在は Create Next App の初期構成に、Vitest によるテスト環境と Supabase への接続設定を追加した段階。

## 技術スタック

- フレームワーク: Next.js 16.5（App Router）
- UI: React 19.3
- 言語: TypeScript 5
- スタイリング: Tailwind CSS v4.3
- データベース: Supabase（`@supabase/supabase-js` + `@supabase/ssr`）
- テスト: Vitest 5 + React Testing Library（jsdom）
- Lint: ESLint 10（`eslint-config-next`）

### 注意点

- 学習データと異なる API が多いため、実装前に `node_modules/next/dist/docs/`（App Router は `app/` 配下）の該当ガイドを確認すること。
- `next.config.ts` で `cacheComponents` と `partialPrefetching` が有効。データ取得やキャッシュの書き方はこれらを前提にする。
- Tailwind CSS v4 は PostCSS ではなく、Turbopack のローダー（`@tailwindcss/turbopack`）経由で `*.css` に適用される。テーマ変数は `src/app/globals.css` の `@theme inline` で定義。
- ページやレイアウトの props には、Next.js が生成するグローバル型（例: `LayoutProps<"/">`）を使う。

## ディレクトリ構成

```
task-kanban/
├── src/
│   ├── app/              # App Router のページ・レイアウト
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css   # Tailwind 読み込み・テーマ変数（@theme inline）
│   ├── lib/
│   │   └── supabase/     # Supabase クライアントと接続確認
│   ├── instrumentation.ts  # サーバー起動時の Supabase 接続チェック
│   └── __tests__/        # Vitest のテスト
├── public/               # 静的ファイル
├── next.config.ts
├── vitest.config.mts
├── eslint.config.mjs
└── tsconfig.json
```

- パスエイリアス `@/*` は `./src/*` を指す。

## Supabase

- プロジェクト: `task-kanban`（ref: `npzuhupbmsuimplhccxr`、リージョン: ap-northeast-1）。
- 環境変数: `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`。キー名は `.env.example`、実際の値は `.env.local`（コミットしない）に置く。
- クライアント:
  - `@/lib/supabase/client`: ブラウザ用（`createBrowserClient`）
  - `@/lib/supabase/server`: サーバー用（`createServerClient` + cookie管理）
  - どちらも `createClient()` をエクスポート。サーバー用は `async` 関数（`await cookies()` のため）。
- **注意**: アプリのデータ取得には REST API を直接呼ばず、`@supabase/supabase-js` のクライアント（`@/lib/supabase/client` / `server`）を使うこと。cookie によるセッション管理はクライアント経由でないと効かず、型付け（スキーマから生成した型）もクライアントを前提にするため。（`check-connection.ts` は起動時の疎通確認のためだけに `fetch` を直接使っている例外）
- Server Components からは cookie を書き込めないため、`server.ts` の `setAll` は例外を無視している。認証を導入するときは `proxy.ts` でのセッション更新が必要（未実装）。
- 起動時の接続チェック: `src/instrumentation.ts` の `register()` が Node.js ランタイムのときに `checkSupabaseConnection()` を実行する。成功したときは何も出力せず、環境変数が足りないときと接続に失敗したときだけ `console.error` で出力する。
- テストでは外部依存の `fetch` を `vi.stubGlobal` でモックする（例: `src/__tests__/check-connection.test.ts`）。
- 新しいテーブルは anon / authenticated へのテーブル権限が自動で付かないため、マイグレーションで RLS ポリシーと一緒に `grant` も書くこと。

## 開発コマンド

- `npm run dev` — 開発サーバー（http://localhost:3000）
- `npm run build` — 本番ビルド
- `npm run lint` — ESLint（flat config: `eslint.config.mjs`）
- `npm test` — Vitest を監視モードで起動
- `npx vitest run` — 全テストを1回だけ実行
- `npx vitest run src/__tests__/page.test.tsx` — 単一ファイルのみ実行
- `npx vitest run -t "テスト名"` — テスト名で絞り込み

## コーディングルール

- 変更後は必ず `npm test` でテストが通ることを確認してください
- 変更は1つの関心事に絞り、小さい単位で行ってください
- 指示された範囲以外のコードを変更しないでください

## コーディング規約

- コンポーネントは関数コンポーネントで記述してください
- 変数名・関数名はキャメルケースで書いてください
- コミットメッセージは日本語で書いてください

## テストルール

- 網羅性: 正常系・異常系・境界値を検討してください
- 可読性: テスト名に条件と期待する結果を明示してください
- 保守性: 実装の内部構造ではなくユーザーから見た振る舞いをテストしてください
- 独立性: テスト間で状態を共有しないでください
- 状態遷移: 画面遷移の順方向・逆方向を検証してください
- モック方針: 外部依存のみモック化してください

### テスト環境

- Vitest + React Testing Library、環境は jsdom（`vitest.config.mts`）。テストは `src/__tests__/` に置く。
- パスエイリアスは Vite 標準の `resolve.tsconfigPaths: true` で解決している（`vite-tsconfig-paths` プラグインは使わない）。
- Vitest は `async` Server Components をサポートしない。それらと App Router のナビゲーションは E2E テストの対象になる。

## 禁止事項

- console.logを本番コードに残さないでください
- 既存のテストを削除しないでください
- any型を使用しないでください

## MCP活用ルール

- Next.js・Supabase・Vitestなどの最新仕様はContext7 MCPを使って公式ドキュメントを確認してください
- Supabase MCPサーバーが利用可能。プロジェクト操作（マイグレーション適用、SQL実行、Edge Functions等）に使用する。
