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
      <AddTaskForm
        createTaskAction={createTaskAction}
        onCreated={(task) => setTasks((current) => [...current, task])}
      />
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
  createTaskAction: (formData: FormData) => Promise<ActionResult<Task>>;
  onCreated: (task: Task) => void;
};

function AddTaskForm({ createTaskAction, onCreated }: AddTaskFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fieldId = useId();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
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
    setError(null);
    form.reset();
  }

  return (
    <form
      aria-label="タスクを追加"
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-700"
    >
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
      <button
        type="submit"
        disabled={pending}
        className="self-end rounded-md bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        追加
      </button>
    </form>
  );
}
