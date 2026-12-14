import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AddTaskForm } from "@/components/add-task-form";
import type { TaskStatus } from "@/lib/tasks/validation";
import { buildTask } from "./helpers/task-fixtures";

afterEach(() => {
  cleanup();
});

function renderAddForm(status: TaskStatus = "todo", statusLabel = "未着手") {
  const createTaskAction = vi.fn();
  const onCreated = vi.fn();
  render(
    <AddTaskForm
      status={status}
      statusLabel={statusLabel}
      createTaskAction={createTaskAction}
      onCreated={onCreated}
    />,
  );
  return { createTaskAction, onCreated };
}

function openForm(statusLabel = "未着手") {
  fireEvent.click(screen.getByRole("button", { name: "タスクを追加" }));
  return screen.getByRole("form", { name: `${statusLabel}にタスクを追加` });
}

function fillAndSubmit(form: HTMLElement, title: string) {
  fireEvent.change(within(form).getByLabelText("タイトル"), { target: { value: title } });
  fireEvent.click(within(form).getByRole("button", { name: "追加" }));
}

describe("開閉", () => {
  test("最初は「タスクを追加」ボタンだけが表示され、フォームは閉じている", () => {
    renderAddForm();

    expect(screen.getByRole("button", { name: "タスクを追加" })).toBeDefined();
    expect(screen.queryByRole("form")).toBeNull();
  });

  test("「タスクを追加」を押すとフォームが開き、タイトル欄にフォーカスが移る", () => {
    renderAddForm();

    const form = openForm();

    expect(document.activeElement).toBe(within(form).getByLabelText("タイトル"));
    expect(screen.queryByRole("button", { name: "タスクを追加" })).toBeNull();
  });

  test("キャンセルするとフォームが閉じ、もう一度開くと入力とエラーは消えている", () => {
    renderAddForm();
    let form = openForm();
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));
    expect(within(form).getByRole("alert")).toBeDefined();

    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));
    expect(screen.queryByRole("form")).toBeNull();

    form = openForm();
    expect(within(form).getByLabelText("タイトル")).toHaveProperty("value", "");
    expect(within(form).queryByRole("alert")).toBeNull();
  });
});

describe("追加", () => {
  test.each<[TaskStatus, string]>([
    ["todo", "未着手"],
    ["in_progress", "進行中"],
    ["done", "完了"],
  ])("ステータス %s のフォームから追加すると、そのステータスで送られる", (status, label) => {
    const { createTaskAction } = renderAddForm(status, label);
    createTaskAction.mockReturnValue(new Promise(() => {}));

    fillAndSubmit(openForm(label), "新規タスク");

    const formData: FormData = createTaskAction.mock.calls[0][0];
    expect(formData.get("status")).toBe(status);
  });

  test("追加に成功すると、作られたタスクが通知されてフォームが閉じる", async () => {
    const { createTaskAction, onCreated } = renderAddForm();
    const created = buildTask({ id: "new", title: "新規タスク" });
    createTaskAction.mockResolvedValue({ ok: true, data: created });

    fillAndSubmit(openForm(), "新規タスク");

    expect(await screen.findByRole("button", { name: "タスクを追加" })).toBeDefined();
    expect(onCreated).toHaveBeenCalledWith(created);
    expect(screen.queryByRole("form")).toBeNull();
  });

  test("追加に失敗するとエラーが表示されてフォームは開いたままになる", async () => {
    const { createTaskAction, onCreated } = renderAddForm();
    createTaskAction.mockResolvedValue({ ok: false, error: "タスクの追加に失敗しました" });

    const form = openForm();
    fillAndSubmit(form, "新規タスク");

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タスクの追加に失敗しました",
    );
    expect(screen.getByRole("form", { name: "未着手にタスクを追加" })).toBeDefined();
    expect(onCreated).not.toHaveBeenCalled();
  });
});
