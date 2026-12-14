import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { TaskCard } from "@/components/task-card";
import type { Task } from "@/lib/tasks/validation";
import { buildTask } from "./helpers/task-fixtures";

afterEach(() => {
  cleanup();
});

function renderCard(task: Task = buildTask()) {
  const updateTaskAction = vi.fn();
  const onUpdated = vi.fn();
  const onDeleteRequest = vi.fn();
  render(
    <TaskCard
      task={task}
      updateTaskAction={updateTaskAction}
      onUpdated={onUpdated}
      onDeleteRequest={onDeleteRequest}
    />,
  );
  return { updateTaskAction, onUpdated, onDeleteRequest };
}

function openEditor() {
  fireEvent.click(screen.getByRole("button", { name: "編集" }));
  return screen.getByRole("form", { name: "タスクを編集" });
}

describe("表示", () => {
  test("タイトルを名前にしたカードに、タイトルと説明が表示される", () => {
    renderCard(buildTask({ title: "買い物", description: "牛乳を買う" }));

    const card = screen.getByRole("article", { name: "買い物" });
    expect(within(card).getByRole("heading", { name: "買い物" })).toBeDefined();
    expect(within(card).getByText("牛乳を買う")).toBeDefined();
  });

  test("説明が空のときは、説明の段落が表示されない", () => {
    renderCard(buildTask({ title: "買い物", description: "" }));

    const card = screen.getByRole("article", { name: "買い物" });
    expect(card.querySelector("p")).toBeNull();
  });
});

describe("編集", () => {
  test("編集を押すと現在の内容が入った編集フォームになり、キャンセルで表示に戻る", () => {
    renderCard(buildTask({ title: "買い物", description: "牛乳を買う", status: "in_progress" }));

    const form = openEditor();
    expect(within(form).getByLabelText("タイトル")).toHaveProperty("value", "買い物");
    expect(within(form).getByLabelText("説明")).toHaveProperty("value", "牛乳を買う");
    expect(within(form).getByLabelText("ステータス")).toHaveProperty("value", "in_progress");

    fireEvent.click(within(form).getByRole("button", { name: "キャンセル" }));

    expect(screen.queryByRole("form", { name: "タスクを編集" })).toBeNull();
    expect(screen.getByRole("button", { name: "編集" })).toBeDefined();
  });

  test("保存に成功すると、タスクの id 付きで更新処理が呼ばれ、結果が通知されて表示に戻る", async () => {
    const { updateTaskAction, onUpdated } = renderCard(buildTask({ id: "task-9" }));
    const updated = buildTask({ id: "task-9", title: "買い出し" });
    updateTaskAction.mockResolvedValue({ ok: true, data: updated });

    const form = openEditor();
    fireEvent.change(within(form).getByLabelText("タイトル"), {
      target: { value: "買い出し" },
    });
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect(await screen.findByRole("button", { name: "編集" })).toBeDefined();
    expect(updateTaskAction).toHaveBeenCalledWith("task-9", expect.any(FormData));
    expect(onUpdated).toHaveBeenCalledWith(updated);
  });

  test("保存に失敗するとエラーが表示され、編集フォームは開いたままになる", async () => {
    const { updateTaskAction, onUpdated } = renderCard();
    updateTaskAction.mockResolvedValue({ ok: false, error: "タスクの更新に失敗しました" });

    const form = openEditor();
    fireEvent.click(within(form).getByRole("button", { name: "保存" }));

    expect((await within(form).findByRole("alert")).textContent).toBe(
      "タスクの更新に失敗しました",
    );
    expect(screen.getByRole("form", { name: "タスクを編集" })).toBeDefined();
    expect(onUpdated).not.toHaveBeenCalled();
  });
});

describe("削除", () => {
  test("削除ボタンを押すと、そのタスクで削除の依頼が通知される", () => {
    const task = buildTask({ title: "買い物" });
    const { onDeleteRequest } = renderCard(task);

    fireEvent.click(screen.getByRole("button", { name: "削除" }));

    expect(onDeleteRequest).toHaveBeenCalledWith(task);
  });
});
