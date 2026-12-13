"use client";

import { type FormEvent, useId, useState } from "react";
import type { ActionResult } from "@/app/actions";
import {
  DESCRIPTION_MAX_LENGTH,
  TASK_STATUSES,
  TITLE_MAX_LENGTH,
  type Task,
  validateTaskInput,
} from "@/lib/tasks/validation";

type TaskCardProps = {
  task: Task;
  updateTaskAction: (id: string, formData: FormData) => Promise<ActionResult<Task>>;
  onUpdated: (task: Task) => void;
  onDeleteRequest: (task: Task) => void;
};

export function TaskCard({
  task,
  updateTaskAction,
  onUpdated,
  onDeleteRequest,
}: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fieldId = useId();

  function closeEditor() {
    setIsEditing(false);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const validation = validateTaskInput(formData);
    if (!validation.ok) {
      setError(Object.values(validation.errors).join(" "));
      return;
    }

    setPending(true);
    const result = await updateTaskAction(task.id, formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onUpdated(result.data);
    closeEditor();
  }

  return (
    <article
      aria-label={task.title}
      className="rounded-md border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
    >
      {isEditing ? (
        <form aria-label="タスクを編集" onSubmit={handleSubmit} className="flex flex-col gap-2">
          <label htmlFor={`${fieldId}-title`} className="text-xs font-medium">
            タイトル
          </label>
          <input
            id={`${fieldId}-title`}
            name="title"
            defaultValue={task.title}
            maxLength={TITLE_MAX_LENGTH}
            className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
          <label htmlFor={`${fieldId}-description`} className="text-xs font-medium">
            説明
          </label>
          <textarea
            id={`${fieldId}-description`}
            name="description"
            defaultValue={task.description}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={3}
            className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
          <label htmlFor={`${fieldId}-status`} className="text-xs font-medium">
            ステータス
          </label>
          <select
            id={`${fieldId}-status`}
            name="status"
            defaultValue={task.status}
            className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          >
            {TASK_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeEditor}
              disabled={pending}
              className="rounded border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded bg-zinc-900 px-3 py-1 text-sm text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              保存
            </button>
          </div>
        </form>
      ) : (
        <>
          <h3 className="font-medium break-words">{task.title}</h3>
          {task.description && (
            <p className="mt-1 text-sm whitespace-pre-wrap break-words text-zinc-600 dark:text-zinc-400">
              {task.description}
            </p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="rounded px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              編集
            </button>
            <button
              type="button"
              onClick={() => onDeleteRequest(task)}
              className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
            >
              削除
            </button>
          </div>
        </>
      )}
    </article>
  );
}
