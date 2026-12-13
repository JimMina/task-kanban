import { afterEach, describe, expect, test, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { KanbanBoard } from "@/components/kanban-board";
import type { Task } from "@/lib/tasks/validation";

afterEach(() => {
  cleanup();
});

function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    title: "買い物",
    description: "牛乳を買う",
    status: "todo",
    created_at: "2026-12-13T00:00:00.000Z",
    updated_at: "2026-12-13T00:00:00.000Z",
    ...overrides,
  };
}

function renderBoard(initialTasks: Task[] = []) {
  const createTaskAction = vi.fn();
  const updateTaskAction = vi.fn();
  const deleteTaskAction = vi.fn();
  const utils = render(
    <KanbanBoard
      initialTasks={initialTasks}
      createTaskAction={createTaskAction}
      updateTaskAction={updateTaskAction}
      deleteTaskAction={deleteTaskAction}
    />,
  );
  return { ...utils, createTaskAction, updateTaskAction, deleteTaskAction };
}

type ColumnName = "未着手" | "進行中" | "完了";

function getColumn(name: ColumnName) {
  return screen.getByRole("region", { name });
}

function openAddForm(column: ColumnName) {
  fireEvent.click(
    within(getColumn(column)).getByRole("button", { name: "タスクを追加" }),
  );
  return within(getColumn(column)).getByRole("form", {
    name: `${column}にタスクを追加`,
  });
}

describe("一覧表示", () => {
  test("タスクがステータスに対応する列に表示される", () => {
    renderBoard([
      buildTask({ id: "1", title: "企画書", status: "todo" }),
      buildTask({ id: "2", title: "実装", status: "in_progress" }),
      buildTask({ id: "3", title: "レビュー", status: "done" }),
    ]);

    expect(within(getColumn("未着手")).getByRole("article", { name: "企画書" })).toBeDefined();
    expect(within(getColumn("進行中")).getByRole("article", { name: "実装" })).toBeDefined();
    expect(within(getColumn("完了")).getByRole("article", { name: "レビュー" })).toBeDefined();
  });

  test("タスクのタイトルと説明が表示される", () => {
    renderBoard([buildTask({ title: "買い物", description: "牛乳を買う" })]);

    const card = screen.getByRole("article", { name: "買い物" });
    expect(within(card).getByText("牛乳を買う")).toBeDefined();
  });

  test("タスクが0件だとすべての列に「タスクはありません」と表示される", () => {
    renderBoard([]);

    expect(within(getColumn("未着手")).getByText("タスクはありません")).toBeDefined();
    expect(within(getColumn("進行中")).getByText("タスクはありません")).toBeDefined();
    expect(within(getColumn("完了")).getByText("タスクはありません")).toBeDefined();
  });

  test("サーバーから新しい一覧が渡されると表示が置き換わる", () => {
    const { rerender, createTaskAction, updateTaskAction, deleteTaskAction } =
      renderBoard([buildTask({ id: "1", title: "古いタスク" })]);

    rerender(
      <KanbanBoard
        initialTasks={[buildTask({ id: "2", title: "新しいタスク" })]}
        createTaskAction={createTaskAction}
        updateTaskAction={updateTaskAction}
        deleteTaskAction={deleteTaskAction}
      />,
    );

    expect(screen.queryByRole("article", { name: "古いタスク" })).toBeNull();
    expect(screen.getByRole("article", { name: "新しいタスク" })).toBeDefined();
  });
});

describe("追加", () => {
  test.each<ColumnName>(["未着手", "進行中", "完了"])(
    "「%s」列の「タスクを追加」を押すと、その列に追加フォームが開く",
    (column) => {
      renderBoard([]);

      const form = openAddForm(column);

      expect(within(form).getByLabelText("タイトル")).toBeDefined();
      expect(
        within(getColumn(column)).queryByRole("button", { name: "タスクを追加" }),
      ).toBeNull();
    },
  );

  test("追加フォームでキャンセルするとフォームが閉じ、「タスクを追加」ボタンに戻る", () => {
    const { createTaskAction } = renderBoard([]);
    const form = openAddForm("進行中");

    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("form", { name: "進行中にタスクを追加" })).toBeNull();
    expect(
      within(getColumn("進行中")).getByRole("button", { name: "タスクを追加" }),
    ).toBeDefined();
    expect(createTaskAction).not.toHaveBeenCalled();
  });

  test("「未着手」列からタイトルを入力して追加すると、すぐ「未着手」列に表示されフォームが閉じる", async () => {
    const { createTaskAction } = renderBoard([]);
    createTaskAction.mockResolvedValue({
      ok: true,
      data: buildTask({ id: "new", title: "新規タスク", description: "" }),
    });
    const form = openAddForm("未着手");

    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "新規タスク" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(
      await within(getColumn("未着手")).findByRole("article", { name: "新規タスク" }),
    ).toBeDefined();
    expect(createTaskAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("form", { name: "未着手にタスクを追加" })).toBeNull();
  });

  test.each<[ColumnName, string]>([
    ["未着手", "todo"],
    ["進行中", "in_progress"],
    ["完了", "done"],
  ])("「%s」列から追加すると、ステータス %s で追加処理が呼ばれる", (column, status) => {
    const { createTaskAction } = renderBoard([]);
    createTaskAction.mockReturnValue(new Promise(() => {}));
    const form = openAddForm(column);

    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "新規タスク" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(createTaskAction).toHaveBeenCalledTimes(1);
    const formData: FormData = createTaskAction.mock.calls[0][0];
    expect(formData.get("status")).toBe(status);
  });

  test.each<[ColumnName, "in_progress" | "done"]>([
    ["進行中", "in_progress"],
    ["完了", "done"],
  ])("「%s」列から追加すると、すぐその列に表示される", async (column, status) => {
    const { createTaskAction } = renderBoard([]);
    createTaskAction.mockResolvedValue({
      ok: true,
      data: buildTask({ id: "new", title: "新規タスク", status }),
    });
    const form = openAddForm(column);

    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "新規タスク" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(
      await within(getColumn(column)).findByRole("article", { name: "新規タスク" }),
    ).toBeDefined();
    expect(within(getColumn("未着手")).queryByRole("article", { name: "新規タスク" })).toBeNull();
  });

  test("タイトルが空のまま追加するとエラーが表示され、追加処理は呼ばれない", () => {
    const { createTaskAction } = renderBoard([]);
    const form = openAddForm("未着手");

    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect(within(form).getByRole("alert").textContent).toBe(
      "タイトルを入力してください",
    );
    expect(createTaskAction).not.toHaveBeenCalled();
  });

  test("追加に失敗するとエラーが表示されてフォームは開いたままになり、一覧は変わらない", async () => {
    const { createTaskAction } = renderBoard([]);
    createTaskAction.mockResolvedValue({
      ok: false,
      error: "タスクの追加に失敗しました",
    });
    const form = openAddForm("未着手");

    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "新規タスク" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "追加" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タスクの追加に失敗しました",
    );
    expect(screen.getByRole("form", { name: "未着手にタスクを追加" })).toBeDefined();
    expect(screen.queryByRole("article", { name: "新規タスク" })).toBeNull();
  });
});

describe("編集", () => {
  test("編集を開くと現在の内容が入ったフォームになり、キャンセルで元の表示に戻る", () => {
    renderBoard([buildTask({ title: "買い物", description: "牛乳を買う" })]);
    const card = screen.getByRole("article", { name: "買い物" });

    fireEvent.click(within(card).getByRole("button", { name: "編集" }));

    const editForm = screen.getByRole("form", { name: "タスクを編集" });
    expect(within(editForm).getByLabelText("タイトル")).toHaveProperty("value", "買い物");
    expect(within(editForm).getByLabelText("説明")).toHaveProperty("value", "牛乳を買う");
    expect(within(editForm).getByLabelText("ステータス")).toHaveProperty("value", "todo");

    fireEvent.click(within(editForm).getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("form", { name: "タスクを編集" })).toBeNull();
    expect(screen.getByRole("article", { name: "買い物" })).toBeDefined();
  });

  test("編集中にキャンセルすると、入力途中の内容は保存されない", () => {
    const { updateTaskAction } = renderBoard([buildTask({ title: "買い物" })]);
    fireEvent.click(screen.getByRole("button", { name: "編集" }));
    const editForm = screen.getByRole("form", { name: "タスクを編集" });

    fireEvent.change(within(editForm).getByLabelText("タイトル"), {
      target: { value: "書きかけ" },
    });
    fireEvent.click(within(editForm).getByRole("button", { name: "キャンセル" }));

    expect(screen.getByRole("article", { name: "買い物" })).toBeDefined();
    expect(screen.queryByRole("article", { name: "書きかけ" })).toBeNull();
    expect(updateTaskAction).not.toHaveBeenCalled();
  });

  test("内容を変えて保存すると、すぐ表示が更新されて編集フォームが閉じる", async () => {
    const { updateTaskAction } = renderBoard([buildTask({ id: "task-1", title: "買い物" })]);
    updateTaskAction.mockResolvedValue({
      ok: true,
      data: buildTask({ id: "task-1", title: "買い出し", description: "パンも買う" }),
    });
    fireEvent.click(screen.getByRole("button", { name: "編集" }));
    const editForm = screen.getByRole("form", { name: "タスクを編集" });

    fireEvent.change(within(editForm).getByLabelText("タイトル"), {
      target: { value: "買い出し" },
    });
    fireEvent.click(within(editForm).getByRole("button", { name: "保存" }));

    const card = await screen.findByRole("article", { name: "買い出し" });
    expect(within(card).getByText("パンも買う")).toBeDefined();
    expect(screen.queryByRole("form", { name: "タスクを編集" })).toBeNull();
    expect(updateTaskAction).toHaveBeenCalledWith("task-1", expect.any(FormData));
  });

  test("ステータスを「完了」に変えて保存すると「完了」列に移動する", async () => {
    const { updateTaskAction } = renderBoard([buildTask({ title: "買い物", status: "todo" })]);
    updateTaskAction.mockResolvedValue({
      ok: true,
      data: buildTask({ title: "買い物", status: "done" }),
    });
    fireEvent.click(screen.getByRole("button", { name: "編集" }));
    const editForm = screen.getByRole("form", { name: "タスクを編集" });

    fireEvent.change(within(editForm).getByLabelText("ステータス"), {
      target: { value: "done" },
    });
    fireEvent.click(within(editForm).getByRole("button", { name: "保存" }));

    expect(
      await within(getColumn("完了")).findByRole("article", { name: "買い物" }),
    ).toBeDefined();
    expect(within(getColumn("未着手")).queryByRole("article", { name: "買い物" })).toBeNull();
  });

  test("タイトルを空にして保存するとエラーが表示され、更新処理は呼ばれない", () => {
    const { updateTaskAction } = renderBoard([buildTask({ title: "買い物" })]);
    fireEvent.click(screen.getByRole("button", { name: "編集" }));
    const editForm = screen.getByRole("form", { name: "タスクを編集" });

    fireEvent.change(within(editForm).getByLabelText("タイトル"), {
      target: { value: "" },
    });
    fireEvent.click(within(editForm).getByRole("button", { name: "保存" }));

    expect(within(editForm).getByRole("alert").textContent).toBe(
      "タイトルを入力してください",
    );
    expect(updateTaskAction).not.toHaveBeenCalled();
  });

  test("更新に失敗するとエラーが表示され、編集フォームは開いたままになる", async () => {
    const { updateTaskAction } = renderBoard([buildTask({ title: "買い物" })]);
    updateTaskAction.mockResolvedValue({
      ok: false,
      error: "タスクの更新に失敗しました",
    });
    fireEvent.click(screen.getByRole("button", { name: "編集" }));
    const editForm = screen.getByRole("form", { name: "タスクを編集" });

    fireEvent.click(within(editForm).getByRole("button", { name: "保存" }));

    expect((await within(editForm).findByRole("alert")).textContent).toBe(
      "タスクの更新に失敗しました",
    );
    expect(screen.getByRole("form", { name: "タスクを編集" })).toBeDefined();
  });
});

describe("削除", () => {
  test("削除ボタンを押すと、タスク名を含む確認ダイアログが表示される", () => {
    renderBoard([buildTask({ title: "買い物" })]);

    fireEvent.click(screen.getByRole("button", { name: "削除" }));

    const dialog = screen.getByRole("alertdialog", { name: "タスクを削除しますか？" });
    expect(within(dialog).getByText(/「買い物」を削除します/)).toBeDefined();
  });

  test("確認ダイアログでキャンセルすると、ダイアログが閉じてタスクは残る", () => {
    const { deleteTaskAction } = renderBoard([buildTask({ title: "買い物" })]);
    fireEvent.click(screen.getByRole("button", { name: "削除" }));

    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "キャンセル" }),
    );

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("article", { name: "買い物" })).toBeDefined();
    expect(deleteTaskAction).not.toHaveBeenCalled();
  });

  test("確認ダイアログで削除を確定すると、すぐ一覧から消えてダイアログが閉じる", async () => {
    const { deleteTaskAction } = renderBoard([
      buildTask({ id: "task-1", title: "買い物" }),
      buildTask({ id: "task-2", title: "掃除" }),
    ]);
    deleteTaskAction.mockResolvedValue({ ok: true, data: { id: "task-1" } });
    const card = screen.getByRole("article", { name: "買い物" });
    fireEvent.click(within(card).getByRole("button", { name: "削除" }));

    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "削除する" }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("article", { name: "買い物" })).toBeNull();
    });
    expect(screen.getByRole("article", { name: "掃除" })).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(deleteTaskAction).toHaveBeenCalledWith("task-1");
  });

  test("削除に失敗するとダイアログにエラーが表示され、タスクは残る", async () => {
    const { deleteTaskAction } = renderBoard([buildTask({ title: "買い物" })]);
    deleteTaskAction.mockResolvedValue({
      ok: false,
      error: "タスクの削除に失敗しました",
    });
    fireEvent.click(screen.getByRole("button", { name: "削除" }));
    const dialog = screen.getByRole("alertdialog");

    fireEvent.click(within(dialog).getByRole("button", { name: "削除する" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "タスクの削除に失敗しました",
    );
    // ダイアログが開いている間、背後の画面は aria-hidden になるため hidden: true で探す
    expect(screen.getByRole("article", { name: "買い物", hidden: true })).toBeDefined();
  });
});
