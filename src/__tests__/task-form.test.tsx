import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { TaskForm } from "@/components/task-form";
import type { TaskInput } from "@/lib/tasks/validation";
import { buildTask } from "./helpers/task-fixtures";

afterEach(() => {
  cleanup();
});

type Options = {
  defaultValues?: Partial<TaskInput>;
  showStatusSelect?: boolean;
};

function renderForm({ defaultValues, showStatusSelect }: Options = {}) {
  const onSubmit = vi.fn();
  const onSuccess = vi.fn();
  const onCancel = vi.fn();
  render(
    <TaskForm
      ariaLabel="テスト用フォーム"
      submitLabel="送信"
      defaultValues={defaultValues}
      showStatusSelect={showStatusSelect}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      onCancel={onCancel}
    />,
  );
  const form = screen.getByRole("form", { name: "テスト用フォーム" });
  return { form, onSubmit, onSuccess, onCancel };
}

function typeTitle(form: HTMLElement, value: string) {
  fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value } });
}

function submit(form: HTMLElement) {
  fireEvent.click(within(form).getByRole("button", { name: "送信" }));
}

describe("表示", () => {
  test("初期値を渡すと、タイトル・説明・ステータスに入った状態で表示される", () => {
    const { form } = renderForm({
      defaultValues: { title: "買い物", description: "牛乳を買う", status: "in_progress" },
      showStatusSelect: true,
    });

    expect(within(form).getByLabelText("タイトル")).toHaveProperty("value", "買い物");
    expect(within(form).getByLabelText("説明")).toHaveProperty("value", "牛乳を買う");
    expect(within(form).getByLabelText("ステータス")).toHaveProperty("value", "in_progress");
  });

  test("ステータスの選択欄を出さない指定だと、ステータスの入力欄は表示されない", () => {
    const { form } = renderForm({ showStatusSelect: false });

    expect(within(form).queryByLabelText("ステータス")).toBeNull();
  });
});

describe("入力チェック", () => {
  test("タイトルが空のまま送信するとエラーが表示され、送信処理は呼ばれない", () => {
    const { form, onSubmit } = renderForm();

    submit(form);

    expect(within(form).getByRole("alert").textContent).toBe("タイトルを入力してください");
    expect(within(form).getByLabelText("タイトル").getAttribute("aria-invalid")).toBe("true");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("タイトルが空白だけだとエラーになり、送信処理は呼ばれない", () => {
    const { form, onSubmit } = renderForm();

    typeTitle(form, "   ");
    submit(form);

    expect(within(form).getByRole("alert").textContent).toBe("タイトルを入力してください");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("タイトルが101文字だとエラーになり、送信処理は呼ばれない", () => {
    const { form, onSubmit } = renderForm();

    typeTitle(form, "あ".repeat(101));
    submit(form);

    expect(within(form).getByRole("alert").textContent).toBe(
      "タイトルは100文字以内で入力してください",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("タイトルがちょうど100文字なら送信処理が呼ばれる", () => {
    const { form, onSubmit } = renderForm();
    onSubmit.mockReturnValue(new Promise(() => {}));

    typeTitle(form, "あ".repeat(100));
    submit(form);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(within(form).queryByRole("alert")).toBeNull();
  });
});

describe("送信", () => {
  test("ステータスの選択欄がないときは、初期値のステータスが送られる", () => {
    const { form, onSubmit } = renderForm({ defaultValues: { status: "done" } });
    onSubmit.mockReturnValue(new Promise(() => {}));

    typeTitle(form, "新規タスク");
    submit(form);

    const formData: FormData = onSubmit.mock.calls[0][0];
    expect(formData.get("title")).toBe("新規タスク");
    expect(formData.get("status")).toBe("done");
  });

  test("ステータスを選び直して送信すると、選んだステータスが送られる", () => {
    const { form, onSubmit } = renderForm({
      defaultValues: { title: "買い物", status: "todo" },
      showStatusSelect: true,
    });
    onSubmit.mockReturnValue(new Promise(() => {}));

    fireEvent.change(within(form).getByLabelText("ステータス"), {
      target: { value: "in_progress" },
    });
    submit(form);

    const formData: FormData = onSubmit.mock.calls[0][0];
    expect(formData.get("status")).toBe("in_progress");
  });

  test("送信中は送信ボタンとキャンセルボタンが押せなくなる", () => {
    const { form, onSubmit } = renderForm();
    onSubmit.mockReturnValue(new Promise(() => {}));

    typeTitle(form, "新規タスク");
    submit(form);

    expect(within(form).getByRole("button", { name: "送信" })).toHaveProperty("disabled", true);
    expect(within(form).getByRole("button", { name: "キャンセル" })).toHaveProperty(
      "disabled",
      true,
    );
  });

  test("送信に成功すると、結果のタスクで成功時の処理が呼ばれる", async () => {
    const { form, onSubmit, onSuccess } = renderForm();
    const created = buildTask({ title: "新規タスク" });
    onSubmit.mockResolvedValue({ ok: true, data: created });

    typeTitle(form, "新規タスク");
    submit(form);

    await vi.waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(created);
    });
  });

  test("送信に失敗するとエラーが表示され、ボタンが再び押せるようになる", async () => {
    const { form, onSubmit, onSuccess } = renderForm();
    onSubmit.mockResolvedValue({ ok: false, error: "保存に失敗しました" });

    typeTitle(form, "新規タスク");
    submit(form);

    expect((await within(form).findByRole("alert")).textContent).toBe("保存に失敗しました");
    expect(within(form).getByRole("button", { name: "送信" })).toHaveProperty("disabled", false);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  test("キャンセルを押すとキャンセル時の処理が呼ばれ、送信処理は呼ばれない", () => {
    const { form, onSubmit, onCancel } = renderForm();

    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
