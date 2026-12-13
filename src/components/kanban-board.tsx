"use client";

import { type FormEvent, useId, useState } from "react";
import type { ActionResult } from "@/app/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TaskCard } from "@/components/task-card";
import {
  DESCRIPTION_MAX_LENGTH,
  TASK_STATUSES,
  TITLE_MAX_LENGTH,
  type Task,
  type TaskStatus,
  validateTaskInput,
} from "@/lib/tasks/validation";

type KanbanBoardProps = {
  initialTasks: Task[];
  createTaskAction: (formData: FormData) => Promise<ActionResult<Task>>;
  updateTaskAction: (id: string, formData: FormData) => Promise<ActionResult<Task>>;
  deleteTaskAction: (id: string) => Promise<ActionResult<{ id: string }>>;
};

export function KanbanBoard({
  initialTasks,
  createTaskAction,
  updateTaskAction,
  deleteTaskAction,
}: KanbanBoardProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [prevInitialTasks, setPrevInitialTasks] = useState(initialTasks);
  // サーバーから新しい一覧が届いたら（refresh 後など）表示を置き換える
  if (initialTasks !== prevInitialTasks) {
    setPrevInitialTasks(initialTasks);
    setTasks(initialTasks);
  }

  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  function handleUpdated(updated: Task) {
    setTasks((current) =>
      current.map((task) => (task.id === updated.id ? updated : task)),
    );
  }

  function closeDeleteDialog() {
    setDeleteTarget(null);
    setDeleteError(null);
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeletePending(true);
    const result = await deleteTaskAction(deleteTarget.id);
    setDeletePending(false);
    if (!result.ok) {
      setDeleteError(result.error);
      return;
    }
    setTasks((current) => current.filter((task) => task.id !== result.data.id));
    closeDeleteDialog();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status.value);
          return (
            <section
              key={status.value}
              aria-label={status.label}
              className="flex flex-col gap-3 rounded-lg bg-zinc-100 p-3 dark:bg-zinc-800/50"
            >
              <h2 className="font-semibold">
                {status.label}
                <span className="ml-2 text-sm font-normal text-zinc-500" aria-label={`${columnTasks.length}件`}>
                  {columnTasks.length}
                </span>
              </h2>
              {columnTasks.length === 0 ? (
                <p className="text-sm text-zinc-500">タスクはありません</p>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    updateTaskAction={updateTaskAction}
                    onUpdated={handleUpdated}
                    onDeleteRequest={setDeleteTarget}
                  />
                ))
              )}
              <AddTaskForm
                status={status.value}
                statusLabel={status.label}
                createTaskAction={createTaskAction}
                onCreated={(task) => setTasks((current) => [...current, task])}
              />
            </section>
          );
        })}
      </div>
      {deleteTarget && (
        <ConfirmDialog
          title="タスクを削除しますか？"
          message={`「${deleteTarget.title}」を削除します。この操作は取り消せません。`}
          confirmLabel="削除する"
          error={deleteError}
          pending={deletePending}
          onConfirm={handleDeleteConfirm}
          onCancel={closeDeleteDialog}
        />
      )}
    </div>
  );
}

type AddTaskFormProps = {
  status: TaskStatus;
  statusLabel: string;
  createTaskAction: (formData: FormData) => Promise<ActionResult<Task>>;
  onCreated: (task: Task) => void;
};

// 列ごとの追加フォーム（ボタンで開閉し、その列のステータスで追加する）
function AddTaskForm({
  status,
  statusLabel,
  createTaskAction,
  onCreated,
}: AddTaskFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fieldId = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const validation = validateTaskInput(formData);
    if (!validation.ok) {
      setError(Object.values(validation.errors).join(" "));
      return;
    }

    setPending(true);
    const result = await createTaskAction(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onCreated(result.data);
    close();
  }

  function close() {
    setIsOpen(false);
    setError(null);
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-md px-2 py-1 text-left text-sm text-zinc-600 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:bg-zinc-700"
      >
        ＋ タスクを追加
      </button>
    );
  }

  return (
    <form
      aria-label={`${statusLabel}にタスクを追加`}
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 rounded-md border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900"
    >
      <input type="hidden" name="status" value={status} />
      <label htmlFor={`${fieldId}-title`} className="text-sm font-medium">
        タイトル
      </label>
      <input
        id={`${fieldId}-title`}
        name="title"
        maxLength={TITLE_MAX_LENGTH}
        placeholder="例: 企画書を書く"
        className="rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      <label htmlFor={`${fieldId}-description`} className="text-sm font-medium">
        説明
      </label>
      <textarea
        id={`${fieldId}-description`}
        name="description"
        maxLength={DESCRIPTION_MAX_LENGTH}
        rows={2}
        className="rounded border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={close}
          disabled={pending}
          className="rounded-md border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          キャンセル
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-zinc-900 px-3 py-1 text-sm text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          追加
        </button>
      </div>
    </form>
  );
}
