// サーバー起動時に1回だけ呼ばれる
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { checkSupabaseConnection } = await import(
    "@/lib/supabase/check-connection"
  );
  const result = await checkSupabaseConnection({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  switch (result.status) {
    case "missing-env":
      console.error(
        `[Supabase] 環境変数が未設定です: ${result.missing.join(", ")}`,
      );
      break;
    case "error":
      console.error(`[Supabase] 接続失敗: ${result.url} (${result.message})`);
      break;
  }
}
