import { describe, expect, test } from "vitest";
import { validateTaskInput } from "@/lib/tasks/validation";

function buildFormData(fields: Record<string, string>) {
  const formData = new FormData();
  Object.entries(fields).forEach(([key, value]) => formData.set(key, value));
  return formData;
}

describe("validateTaskInput", () => {
  describe("タイトル", () => {
    test("タイトルが空だと「タイトルを入力してください」エラーになる", () => {
      const result = validateTaskInput(buildFormData({ title: "" }));

      expect(result).toEqual({
        ok: false,
        errors: { title: "タイトルを入力してください" },
      });
    });

    test("タイトルが空白だけだと未入力としてエラーになる", () => {
      const result = validateTaskInput(buildFormData({ title: "   " }));

      expect(result).toEqual({
        ok: false,
        errors: { title: "タイトルを入力してください" },
      });
    });

    test("タイトルの項目自体が無いと未入力としてエラーになる", () => {
      const result = validateTaskInput(new FormData());

      expect(result).toEqual({
        ok: false,
        errors: { title: "タイトルを入力してください" },
      });
    });

    test("タイトルが1文字なら有効になる", () => {
      const result = validateTaskInput(buildFormData({ title: "a" }));

      expect(result.ok).toBe(true);
    });

    test("タイトルがちょうど100文字なら有効になる", () => {
      const result = validateTaskInput(buildFormData({ title: "あ".repeat(100) }));

      expect(result.ok).toBe(true);
    });

    test("タイトルが101文字だと文字数超過のエラーになる", () => {
      const result = validateTaskInput(buildFormData({ title: "あ".repeat(101) }));

      expect(result).toEqual({
        ok: false,
        errors: { title: "タイトルは100文字以内で入力してください" },
      });
    });

    test("タイトルと説明の前後の空白は取り除かれる", () => {
      const result = validateTaskInput(
        buildFormData({ title: "  買い物  ", description: "  牛乳  " }),
      );

      expect(result).toEqual({
        ok: true,
        data: { title: "買い物", description: "牛乳", status: "todo" },
      });
    });
  });

  describe("説明", () => {
    test("説明が無ければ空文字として有効になる", () => {
      const result = validateTaskInput(buildFormData({ title: "買い物" }));

      expect(result).toEqual({
        ok: true,
        data: { title: "買い物", description: "", status: "todo" },
      });
    });

    test("説明がちょうど1000文字なら有効になる", () => {
      const result = validateTaskInput(
        buildFormData({ title: "買い物", description: "あ".repeat(1000) }),
      );

      expect(result.ok).toBe(true);
    });

    test("説明が1001文字だと文字数超過のエラーになる", () => {
      const result = validateTaskInput(
        buildFormData({ title: "買い物", description: "あ".repeat(1001) }),
      );

      expect(result).toEqual({
        ok: false,
        errors: { description: "説明は1000文字以内で入力してください" },
      });
    });
  });

  describe("ステータス", () => {
    test.each(["todo", "in_progress", "done"])(
      "ステータスが %s なら有効になる",
      (status) => {
        const result = validateTaskInput(buildFormData({ title: "買い物", status }));

        expect(result).toEqual({
          ok: true,
          data: { title: "買い物", description: "", status },
        });
      },
    );

    test("ステータスが無ければ未着手（todo）になる", () => {
      const result = validateTaskInput(buildFormData({ title: "買い物" }));

      expect(result.ok && result.data.status).toBe("todo");
    });

    test("ステータスが不正な値だとエラーになる", () => {
      const result = validateTaskInput(
        buildFormData({ title: "買い物", status: "archived" }),
      );

      expect(result).toEqual({
        ok: false,
        errors: { status: "ステータスが不正です" },
      });
    });
  });

  test("複数の項目が不正だとすべてのエラーを返す", () => {
    const result = validateTaskInput(
      buildFormData({ title: "", description: "あ".repeat(1001), status: "x" }),
    );

    expect(result).toEqual({
      ok: false,
      errors: {
        title: "タイトルを入力してください",
        description: "説明は1000文字以内で入力してください",
        status: "ステータスが不正です",
      },
    });
  });
});
