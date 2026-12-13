import { beforeEach, describe, expect, test, vi } from "vitest";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createTask, deleteTask, updateTask } from "@/app/actions";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

type QueryResult = {
  data: unknown;
  error: { message: string } | null;
};

const taskRow = {
  id: "task-1",
  title: "買い物",
  description: "牛乳を買う",
  status: "todo",
  created_at: "2026-12-13T00:00:00.000Z",
  updated_at: "2026-12-13T00:00:00.000Z",
};

// Supabase のクエリビルダーを模した偽物（メソッドチェーンと await の両方に対応）
function mockSupabase(result: QueryResult) {
  const builder = {
    insert: vi.fn(() => builder),
    update: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    single: vi.fn(() => Promise.resolve(result)),
    then: (
      onFulfilled: (value: QueryResult) => unknown,
      onRejected: (reason: unknown) => unknown,
    ) => Promise.resolve(result).then(onFulfilled, onRejected),
  };
  const client = { from: vi.fn(() => builder) };
  vi.mocked(createClient).mockResolvedValue(
    client as unknown as Awaited<ReturnType<typeof createClient>>,
  );
  return { client, builder };
}

function buildFormData(fields: Record<string, string>) {
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => formData.set(key, value));
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createTask", () => {
  test("正しい入力ならタスクを追加して返し、画面を更新する", async () => {
    const { client, builder } = mockSupabase({ data: taskRow, error: null });

    const result = await createTask(
      buildFormData({ title: " 買い物 ", description: "牛乳を買う" }),
    );

    expect(result).toEqual({ ok: true, data: taskRow });
    expect(client.from).toHaveBeenCalledWith("tasks");
    expect(builder.insert).toHaveBeenCalledWith({
      title: "買い物",
      description: "牛乳を買う",
      status: "todo",
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  test("タイトルが空ならDBを呼ばずにエラーを返す", async () => {
    mockSupabase({ data: null, error: null });

    const result = await createTask(buildFormData({ title: "" }));

    expect(result).toEqual({ ok: false, error: "タイトルを入力してください" });
    expect(createClient).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  test("Supabaseがエラーを返すと失敗メッセージを返し、画面は更新しない", async () => {
    mockSupabase({ data: null, error: { message: "network error" } });

    const result = await createTask(buildFormData({ title: "買い物" }));

    expect(result).toEqual({
      ok: false,
      error: "タスクの追加に失敗しました",
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("updateTask", () => {
  test("正しい入力なら指定したタスクを更新して返し、画面を更新する", async () => {
    const updatedRow = { ...taskRow, title: "買い出し", status: "done" };
    const { builder } = mockSupabase({ data: updatedRow, error: null });

    const result = await updateTask(
      "task-1",
      buildFormData({ title: "買い出し", description: "牛乳を買う", status: "done" }),
    );

    expect(result).toEqual({ ok: true, data: updatedRow });
    expect(builder.update).toHaveBeenCalledWith({
      title: "買い出し",
      description: "牛乳を買う",
      status: "done",
    });
    expect(builder.eq).toHaveBeenCalledWith("id", "task-1");
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  test("ステータスが不正ならDBを呼ばずにエラーを返す", async () => {
    mockSupabase({ data: null, error: null });

    const result = await updateTask(
      "task-1",
      buildFormData({ title: "買い物", status: "archived" }),
    );

    expect(result).toEqual({ ok: false, error: "ステータスが不正です" });
    expect(createClient).not.toHaveBeenCalled();
  });

  test("IDが空ならDBを呼ばずにエラーを返す", async () => {
    mockSupabase({ data: null, error: null });

    const result = await updateTask("", buildFormData({ title: "買い物" }));

    expect(result).toEqual({ ok: false, error: "タスクが指定されていません" });
    expect(createClient).not.toHaveBeenCalled();
  });

  test("Supabaseがエラーを返すと失敗メッセージを返し、画面は更新しない", async () => {
    mockSupabase({ data: null, error: { message: "not found" } });

    const result = await updateTask("task-1", buildFormData({ title: "買い物" }));

    expect(result).toEqual({
      ok: false,
      error: "タスクの更新に失敗しました",
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("deleteTask", () => {
  test("指定したタスクを削除してIDを返し、画面を更新する", async () => {
    const { builder } = mockSupabase({ data: null, error: null });

    const result = await deleteTask("task-1");

    expect(result).toEqual({ ok: true, data: { id: "task-1" } });
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith("id", "task-1");
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  test("IDが空ならDBを呼ばずにエラーを返す", async () => {
    mockSupabase({ data: null, error: null });

    const result = await deleteTask("");

    expect(result).toEqual({ ok: false, error: "タスクが指定されていません" });
    expect(createClient).not.toHaveBeenCalled();
  });

  test("Supabaseがエラーを返すと失敗メッセージを返し、画面は更新しない", async () => {
    mockSupabase({ data: null, error: { message: "network error" } });

    const result = await deleteTask("task-1");

    expect(result).toEqual({
      ok: false,
      error: "タスクの削除に失敗しました",
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});
