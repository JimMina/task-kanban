import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { KanbanColumn } from "@/components/kanban-column";
import type { Task } from "@/lib/tasks/validation";
import { buildTask } from "./helpers/task-fixtures";

afterEach(() => {
  cleanup();
});

function renderColumn(tasks: Task[]) {
  const createTaskAction = vi.fn();
  const updateTaskAction = vi.fn();
  const onCreated = vi.fn();
  const onUpdated = vi.fn();
  const onDeleteRequest = vi.fn();
  render(
    <KanbanColumn
      status="in_progress"
      label="進行中"
      tasks={tasks}
      createTaskAction={createTaskAction}
      updateTaskAction={updateTaskAction}
      onCreated={onCreated}
      onUpdated={onUpdated}
      onDeleteRequest={onDeleteRequest}
    />,
  );
  const column = screen.getByRole("region", { name: "進行中" });
  return { column, createTaskAction, onCreated, onDeleteRequest };
}

describe("見出し", () => {
  test("ステータス名の見出しと、0件の件数が表示される", () => {
    const { column } = renderColumn([]);

    expect(within(column).getByRole("heading", { name: /進行中/ })).toBeDefined();
    expect(within(column).getByLabelText("0件").textContent).toBe("0");
  });

  test("タスクが複数あると、その件数が表示される", () => {
    const { column } = renderColumn([
      buildTask({ id: "1", title: "A" }),
      buildTask({ id: "2", title: "B" }),
      buildTask({ id: "3", title: "C" }),
    ]);

    expect(within(column).getByLabelText("3件").textContent).toBe("3");
  });
});

describe("タスクの一覧", () => {
  test("タスクが0件だと「タスクはありません」と表示される", () => {
    const { column } = renderColumn([]);

    expect(within(column).getByText("タスクはありません")).toBeDefined();
    expect(within(column).queryAllByRole("article")).toHaveLength(0);
  });

  test("渡したタスクが順番どおりカードとして並び、「タスクはありません」は出ない", () => {
    const { column } = renderColumn([
      buildTask({ id: "1", title: "企画書" }),
      buildTask({ id: "2", title: "実装" }),
    ]);

    const names = within(column)
      .getAllByRole("article")
      .map((card) => card.getAttribute("aria-label"));
    expect(names).toEqual(["企画書", "実装"]);
    expect(within(column).queryByText("タスクはありません")).toBeNull();
  });

  test("カードの削除ボタンを押すと、そのタスクで削除の依頼が通知される", () => {
    const task = buildTask({ id: "1", title: "企画書" });
    const { column, onDeleteRequest } = renderColumn([task]);

    fireEvent.click(within(column).getByRole("button", { name: "削除" }));

    expect(onDeleteRequest).toHaveBeenCalledWith(task);
  });
});

describe("追加", () => {
  test("列の追加フォームから追加すると、列のステータスで送られ、結果が通知される", async () => {
    const { column, createTaskAction, onCreated } = renderColumn([]);
    const created = buildTask({ id: "new", title: "新規タスク", status: "in_progress" });
    createTaskAction.mockResolvedValue({ ok: true, data: created });

    fireEvent.click(within(column).getByRole("button", { name: "タスクを追加" }));
    const form = within(column).getByRole("form", { name: "進行中にタスクを追加" });
    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "新規タスク" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    await vi.waitFor(() => {
      expect(onCreated).toHaveBeenCalledWith(created);
    });
    const formData: FormData = createTaskAction.mock.calls[0][0];
    expect(formData.get("status")).toBe("in_progress");
  });
});
