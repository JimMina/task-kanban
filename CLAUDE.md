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

- 設定は `components.json`。部品は `npx shadcn@latest add <名前>` で `src/components/ui/` に追加する（導入済み: button / card / input / textarea / field / label / native-select / alert-dialog / badge / skeleton / separator）。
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
│   │   ├── task-board-loader.tsx   # Supabase から一覧を取得（Server Component）
│   │   ├── kanban-board.tsx        # タスク一覧の state、列と削除ダイアログの組み立て
│   │   ├── kanban-column.tsx       # 1列分（見出し・カード一覧・追加フォーム）
│   │   ├── task-card.tsx           # タスクカード（表示と編集の切り替え）
│   │   ├── add-task-form.tsx       # 列ごとの「タスクを追加」ボタンとフォームの開閉
│   │   ├── task-form.tsx           # 追加・編集で共通のフォーム
│   │   ├── delete-task-dialog.tsx  # 削除の確認（削除中・エラーの state を持つ）
│   │   ├── confirm-dialog.tsx      # 汎用の確認ダイアログ
│   │   ├── board-skeleton.tsx      # 読み込み中の骨組み
│   │   └── ui/           # shadcn/ui の部品（CLI で追加。手で編集しない）
│   ├── lib/
│   │   ├── supabase/     # Supabase クライアントと接続確認
│   │   ├── tasks/        # タスクの型・ステータス定義・入力チェック・Server Actions の型
│   │   └── utils.ts      # shadcn/ui の cn()
│   ├── types/
│   │   └── database.ts   # Supabase から生成した DB の型（手で編集しない）
│   ├── instrumentation.ts  # サーバー起動時の Supabase 接続チェック
│   └── __tests__/        # Vitest のテスト（helpers/ はテスト用の共通データ）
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
- 画面の部品: `KanbanBoard` → `KanbanColumn`（列ごと）→ `TaskCard` / `AddTaskForm`。削除確認は `KanbanBoard` が `DeleteTaskDialog` を出す。
- 書き込み: `src/app/actions.ts` の Server Actions。戻り値は `ActionResult<T>`（`{ ok: true, data }` または `{ ok: false, error }`）で、例外は投げない。成功したら `refresh()` を呼ぶ。
- Client Components が props で受け取る action の型は `@/lib/tasks/action-types`（`CreateTaskAction` / `UpdateTaskAction` / `DeleteTaskAction`）を使い、関数型を手で書かない。
- フォーム: 追加（`AddTaskForm`）と編集（`TaskCard`）はどちらも `TaskForm` を使う。入力チェック・送信中・エラー表示は `TaskForm` にまとまっているので、フォームの項目や挙動はここを変える。
- すぐに反映する仕組み: `KanbanBoard` はタスクをローカル state で持ち、action の結果ですぐ更新する。サーバーから新しい `initialTasks` が届いたら、その内容に置き換える。
- 入力チェック: `validateTaskInput()` をクライアントとサーバーの両方で使う。文字数はコードポイントで数える（DB の `char_length` と同じ）。
- ステータス: 値と表示名は `TASK_STATUSES` で一元管理する。DB の `status` は string 型なので、`toTask()` で `Task` 型に変換してから使う。
- 画面: 列ごとに「タスクを追加」フォームがあり、その列のステータスで追加する。削除の前に確認ダイアログ（`ConfirmDialog`）を出す。

## デザインルール

- UI は shadcn/ui の部品で組む。素の `<button>` や `<input>` に見た目のクラスを直接書かない。必要な部品がなければ `npx shadcn@latest add` で追加する。
- 色はテーマ変数のクラス（`bg-card` / `bg-muted` / `text-muted-foreground` / `text-destructive` / `border` など）を使う。`zinc-500` や `red-600` のような色を直接書かない。例外はステータスの色の丸の未着手（`slate-400`）だけ（`kanban-column.tsx` の `STATUS_DOT_CLASS`: 未着手=slate、進行中=`bg-gold`、完了=`bg-primary`）。
- 配色は緑（`--primary`）とゴールド（`--gold`、`globals.css` で追加した独自変数。クラスは `bg-gold` / `text-gold`）。ゴールドは白背景で文字色にすると読みにくいので、背景・丸・アイコンだけに使う。
- 見た目の基準:
  - 列: `rounded-2xl border bg-muted/40 p-3`。見出しは色の丸＋ステータス名＋件数の `Badge variant="secondary"`。
  - カード: `Card size="sm"`。マウスを乗せると影が濃くなる（`hover:shadow-md`）。
  - 空の状態: 破線枠（`border-dashed`）＋ `text-muted-foreground`。
  - 読み込み中: 文字ではなく `Skeleton` で骨組みを出す。
- ボタン:
  - 主な操作は既定、取り消しは `outline`、削除の確定は `destructive`、目立たせない操作は `ghost`。フォーム内のボタンは `size="sm"`。
  - アイコンだけのボタンは `size="icon-sm"` にして、`aria-label` で名前を付ける。アイコンには `aria-hidden="true"` を付ける。
- フォーム:
  - `FieldGroup` / `Field` / `FieldLabel` で組み、エラーは `FieldError` で出す（`role="alert"` になる）。
  - エラーのときは `Field` に `data-invalid`、入力欄に `aria-invalid` を付ける。
  - 選択肢は Base UI の `Select` ではなく `NativeSelect` を使う。中身が `<select>` なので、テストで `fireEvent.change` と `value` がそのまま使える。
- 確認ダイアログは `AlertDialog`（`ConfirmDialog`）を使う。開いている間は背後の画面が `aria-hidden` になるので、テストでダイアログを開いたまま背後の要素を探すときは `{ hidden: true }` を付ける。
- 部品を差し替えても、テストが頼りにしている role・名前・ラベル（列=`region`、カード=`article`、フォーム名、ボタン名）は変えない。
- デザインを変えたら、Playwright MCP でパソコン幅（1280px）とスマホ幅（375px）のスクリーンショットを撮って確認する。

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
- テスト用のタスクは `src/__tests__/helpers/task-fixtures.ts` の `buildTask()` で作る（ファイル名が `*.test.*` ではないので、テストとしては実行されない）。
- 画面要素の探し方: 列は `region`（名前はステータス名）、タスクカードは `article`（名前はタイトル）、削除確認は `alertdialog`。
- モックを使うテストでは、DB の権限や RLS は確かめられない。テーブルや権限を変えたら、Supabase MCP（`execute_sql` やログ）と実際の画面でも確認する。

## 禁止事項

- console.logを本番コードに残さないでください
- 既存のテストを削除しないでください
- any型を使用しないでください

## MCP活用ルール

- Next.js・Supabase・Vitestなどの最新仕様はContext7 MCPを使って公式ドキュメントを確認してください
- Supabase MCPサーバーが利用可能。プロジェクト操作（マイグレーション適用、SQL実行、Edge Functions等）に使用する。
