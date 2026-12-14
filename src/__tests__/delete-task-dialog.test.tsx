import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { DeleteTaskDialog } from "@/components/delete-task-dialog";
import { buildTask } from "./helpers/task-fixtures";

afterEach(() => {
  cleanup();
});

function renderDialog() {
  const deleteTaskAction = vi.fn();
  const onDeleted = vi.fn();
  const onCancel = vi.fn();
  render(
    <DeleteTaskDialog
      task={buildTask({ id: "task-1", title: "買い物" })}
      deleteTaskAction={deleteTaskAction}
      onDeleted={onDeleted}
      onCancel={onCancel}
    />,
  );
  const dialog = screen.getByRole("alertdialog", { name: "タスクを削除しますか？" });
  return { dialog, deleteTaskAction, onDeleted, onCancel };
}

describe("表示", () => {
  test("タスク名を含む削除確認のメッセージが表示される", () => {
    const { dialog } = renderDialog();

    expect(
      within(dialog).getByText("「買い物」を削除します。この操作は取り消せません。"),
    ).toBeDefined();
  });
});

describe("操作", () => {
  test("キャンセルを押すとキャンセル時の処理が呼ばれ、削除処理は呼ばれない", () => {
    const { dialog, deleteTaskAction, onCancel } = renderDialog();

    fireEvent.click(within(dialog).getByRole("button", { name: "キャンセル" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(deleteTaskAction).not.toHaveBeenCalled();
  });

  test("削除中は「削除する」と「キャンセル」が押せなくなる", () => {
    const { dialog, deleteTaskAction } = renderDialog();
    deleteTaskAction.mockReturnValue(new Promise(() => {}));

    fireEvent.click(within(dialog).getByRole("button", { name: "削除する" }));

    expect(within(dialog).getByRole("button", { name: "削除する" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(within(dialog).getByRole("button", { name: "キャンセル" })).toHaveProperty(
      "disabled",
      true,
    );
  });

  test("削除に成功すると、タスクの id で削除処理が呼ばれ、削除済みの id が通知される", async () => {
    const { dialog, deleteTaskAction, onDeleted } = renderDialog();
    deleteTaskAction.mockResolvedValue({ ok: true, data: { id: "task-1" } });

    fireEvent.click(within(dialog).getByRole("button", { name: "削除する" }));

    await vi.waitFor(() => {
      expect(onDeleted).toHaveBeenCalledWith("task-1");
    });
    expect(deleteTaskAction).toHaveBeenCalledWith("task-1");
  });

  test("削除に失敗するとエラーが表示され、ボタンが再び押せるようになる", async () => {
    const { dialog, deleteTaskAction, onDeleted } = renderDialog();
    deleteTaskAction.mockResolvedValue({ ok: false, error: "タスクの削除に失敗しました" });

    fireEvent.click(within(dialog).getByRole("button", { name: "削除する" }));

    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "タスクの削除に失敗しました",
    );
    expect(within(dialog).getByRole("button", { name: "削除する" })).toHaveProperty(
      "disabled",
      false,
    );
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
