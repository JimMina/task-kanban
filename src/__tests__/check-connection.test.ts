import { afterEach, describe, expect, test, vi } from "vitest";
import { checkSupabaseConnection } from "@/lib/supabase/check-connection";

const url = "https://example.supabase.co";
const key = "sb_publishable_test";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("checkSupabaseConnection", () => {
  test("ヘルスチェックが200を返すと接続成功になる", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkSupabaseConnection({ url, key });

    expect(result).toEqual({ status: "ok", url });
    expect(fetchMock).toHaveBeenCalledWith(`${url}/auth/v1/health`, {
      headers: { apikey: key },
    });
  });

  test("キーが無効で401が返ると接続失敗になりステータスが含まれる", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 401 })),
    );

    const result = await checkSupabaseConnection({ url, key });

    expect(result).toEqual({ status: "error", url, message: "HTTP 401" });
  });

  test("ネットワークエラーが起きると接続失敗になりエラー内容が含まれる", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("getaddrinfo ENOTFOUND")),
    );

    const result = await checkSupabaseConnection({ url, key });

    expect(result).toEqual({
      status: "error",
      url,
      message: "getaddrinfo ENOTFOUND",
    });
  });

  test("URLだけ未設定だとリクエストせずURLの変数名を返す", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkSupabaseConnection({ url: undefined, key });

    expect(result).toEqual({
      status: "missing-env",
      missing: ["NEXT_PUBLIC_SUPABASE_URL"],
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("キーが空文字だと未設定として扱いキーの変数名を返す", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkSupabaseConnection({ url, key: "" });

    expect(result).toEqual({
      status: "missing-env",
      missing: ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"],
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("両方未設定だと2つの変数名をすべて返す", async () => {
    const result = await checkSupabaseConnection({ url: undefined, key: undefined });

    expect(result).toEqual({
      status: "missing-env",
      missing: [
        "NEXT_PUBLIC_SUPABASE_URL",
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      ],
    });
  });
});
