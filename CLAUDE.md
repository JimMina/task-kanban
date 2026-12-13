# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 概要

タスクをカンバン形式で管理する Web アプリケーション。現在は Create Next App の初期構成に、Supabase の `tasks` テーブルを使ったカンバンの基本機能（タスクの一覧・追加・編集・削除）を実装した段階。

## 技術スタック

- フレームワーク: Next.js 16.5（App Router）
- UI: React 19.3
- 言語: TypeScript 5
- スタイリング: Tailwind CSS v4.3
- UI コンポーネント: shadcn/ui（土台は Base UI、スタイルは `base-nova`、アイコンは `lucide-react`）
- データベース: Supabase（`@supabase/supabase-js` + `@supabase/ssr`）
- テスト: Vitest 5 + React Testing Library（jsdom）
- Lint: ESLint 10（`eslint-config-next`）

### 注意点

- 学習データと異なる API が多いため、実装前に `node_modules/next/dist/docs/`（App Router は `app/` 配下）の該当ガイドを確認すること。
- `next.config.ts` で `cacheComponents` と `partialPrefetching` が有効。データ取得やキャッシュの書き方はこれらを前提にする。
- Tailwind CSS v4 は PostCSS ではなく、Turbopack のローダー（`@tailwindcss/turbopack`）経由で `*.css` に適用される。テーマ変数は `src/app/globals.css` の `@theme inline` で定義。
- ページやレイアウトの props には、Next.js が生成するグローバル型（例: `LayoutProps<"/">`）を使う。

### shadcn/ui

- 設定は `components.json`。部品は `npx shadcn@latest add <名前>` で `src/components/ui/` に追加する（まだ部品は入れていない）。
- 土台は Radix ではなく Base UI（`@base-ui/react`）。部品の props や API は Context7 で Base UI 版のドキュメントを確認する。
- クラス名の結合は `@/lib/utils` の `cn()` を使う（`cn` パッケージをそのまま再エクスポートしている）。
- ダークモードは `.dark` クラス方式（`@custom-variant dark`）。OS の設定では自動で切り替わらない。
- `shadcn init` は `globals.css` の `--font-sans` を `var(--font-sans)`（自己参照で無効）に書き換えた。`layout.tsx` のフォント変数は `--font-geist-sans` なので、CLI で `globals.css` が変わったときはこの行が `var(--font-geist-sans)` のままか確認する。

## ディレクトリ構成

```
task-kanban/
├── src/
│   ├── app/              # App Router のページ・レイアウト
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── actions.ts    # Server Actions（タスクの追加・編集・削除）
│   │   └── globals.css   # Tailwind 読み込み・テーマ変数（@theme inline）
│   ├── components/       # カンバン画面のコンポーネント
│   │   └── ui/           # shadcn/ui の部品（CLI で追加。未作成）
│   ├── lib/
│   │   ├── supabase/     # Supabase クライアントと接続確認
│   │   ├── tasks/        # タスクの型・ステータス定義・入力チェック
│   │   └── utils.ts      # shadcn/ui の cn()
│   ├── types/
│   │   └── database.ts   # Supabase から生成した DB の型（手で編集しない）
│   ├── instrumentation.ts  # サーバー起動時の Supabase 接続チェック
│   └── __tests__/        # Vitest のテスト
├── public/               # 静的ファイル
├── components.json       # shadcn/ui の設定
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

### テーブル

- `tasks`: `id`(uuid) / `title`(1〜100文字、前後の空白を除く) / `description`(1000文字まで、既定は空文字) / `status`(`todo` / `in_progress` / `done`) / `created_at` / `updated_at`（トリガーで自動更新）
- RLS は有効。ログイン機能がないため、anon / authenticated に全操作を許すポリシーを暫定で付けている。認証を入れるときに差し替える。
- スキーマの変更は Supabase MCP の `apply_migration` で行う（適用済み: `create_tasks_table`、`grant_tasks_to_api_roles`）。
- 新しいテーブルは anon / authenticated へのテーブル権限が自動で付かないため、マイグレーションで RLS ポリシーと一緒に `grant` も書くこと。
- スキーマを変えたら、`generate_typescript_types` で `src/types/database.ts` を作り直す。
- 文字数の上限やステータスを変えるときは、DB の CHECK 制約と `src/lib/tasks/validation.ts` の両方をそろえる。

## タスク機能の構成

- 読み込み: `page.tsx` → `<Suspense>` → `TaskBoardLoader`（async Server Component。Supabase から取得）→ `KanbanBoard`（Client Component）
- 書き込み: `src/app/actions.ts` の Server Actions。戻り値は `ActionResult<T>`（`{ ok: true, data }` または `{ ok: false, error }`）で、例外は投げない。成功したら `refresh()` を呼ぶ。
- すぐに反映する仕組み: `KanbanBoard` はタスクをローカル state で持ち、action の結果ですぐ更新する。サーバーから新しい `initialTasks` が届いたら、その内容に置き換える。
- 入力チェック: `validateTaskInput()` をクライアントとサーバーの両方で使う。文字数はコードポイントで数える（DB の `char_length` と同じ）。
- ステータス: 値と表示名は `TASK_STATUSES` で一元管理する。DB の `status` は string 型なので、`toTask()` で `Task` 型に変換してから使う。
- 画面: 列ごとに「＋ タスクを追加」フォームがあり、その列のステータスで追加する。削除の前に確認ダイアログ（`ConfirmDialog`）を出す。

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
- Vitest の `globals` が無効なので、React Testing Library の自動 cleanup は効かない。1つのファイルで何度も `render` するときは `afterEach(cleanup)` を書く。
- Client Components は Server Actions を props で受け取るので、テストでは `vi.fn()` を渡す（モジュールのモックは不要）。Server Actions のテストでは、`@/lib/supabase/server` と `next/cache` だけをモックする。
- 画面要素の探し方: 列は `region`（名前はステータス名）、タスクカードは `article`（名前はタイトル）、削除確認は `alertdialog`。
- モックを使うテストでは、DB の権限や RLS は確かめられない。テーブルや権限を変えたら、Supabase MCP（`execute_sql` やログ）と実際の画面でも確認する。

## 禁止事項

- console.logを本番コードに残さないでください
- 既存のテストを削除しないでください
- any型を使用しないでください

## MCP活用ルール

- Next.js・Supabase・Vitestなどの最新仕様はContext7 MCPを使って公式ドキュメントを確認してください
- Supabase MCPサーバーが利用可能。プロジェクト操作（マイグレーション適用、SQL実行、Edge Functions等）に使用する。
