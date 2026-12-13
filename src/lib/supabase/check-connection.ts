export type ConnectionResult =
  | { status: "missing-env"; missing: string[] }
  | { status: "ok"; url: string }
  | { status: "error"; url: string; message: string };

type SupabaseEnv = {
  url: string | undefined;
  key: string | undefined;
};

// Supabase の URL とキーで Auth のヘルスチェックを呼び、接続状況を返す
export async function checkSupabaseConnection(
  env: SupabaseEnv,
): Promise<ConnectionResult> {
  const missing: string[] = [];
  if (!env.url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!env.key) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (!env.url || !env.key) {
    return { status: "missing-env", missing };
  }

  const url = env.url;
  try {
    const response = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: env.key },
    });
    if (!response.ok) {
      return {
        status: "error",
        url,
        message: `HTTP ${response.status}`,
      };
    }
    return { status: "ok", url };
  } catch (error) {
    return {
      status: "error",
      url,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}
