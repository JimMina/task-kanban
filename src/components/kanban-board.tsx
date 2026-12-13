"use client";

import { type FormEvent, useId, useState } from "react";
import { Plus } from "lucide-react";
import type { ActionResult } from "@/app/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TaskCard } from "@/components/task-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  DESCRIPTION_MAX_LENGTH,
  TASK_STATUSES,
  TITLE_MAX_LENGTH,
  type Task,
  type TaskStatus,
  validateTaskInput,
} from "@/lib/tasks/validation";

// 列見出しの色の丸（ステータスごと）
const STATUS_DOT_CLASS: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  done: "bg-emerald-500",
};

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
    <>
      <div className="grid items-start gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status.value);
          return (
            <section
              key={status.value}
              aria-label={status.label}
              className="flex flex-col gap-2.5 rounded-2xl border bg-muted/40 p-3"
            >
              <h2 className="flex items-center gap-2 px-1 py-0.5 text-sm font-semibold">
                <span
                  aria-hidden="true"
                  className={cn("size-2.5 rounded-full", STATUS_DOT_CLASS[status.value])}
                />
                {status.label}
                <Badge
                  variant="secondary"
                  className="ml-auto tabular-nums"
                  aria-label={`${columnTasks.length}件`}
                >
                  {columnTasks.length}
                </Badge>
              </h2>
              {columnTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                  タスクはありません
                </p>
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
    </>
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
      <Button
        type="button"
        variant="ghost"
        className="w-full justify-start text-muted-foreground"
        onClick={() => setIsOpen(true)}
      >
        <Plus aria-hidden="true" />
        タスクを追加
      </Button>
    );
  }

  return (
    <form
      aria-label={`${statusLabel}にタスクを追加`}
      onSubmit={handleSubmit}
      className="rounded-xl bg-card p-3 text-card-foreground shadow-xs ring-1 ring-foreground/10"
    >
      <input type="hidden" name="status" value={status} />
      <FieldGroup className="gap-3">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor={`${fieldId}-title`}>タイトル</FieldLabel>
          <Input
            id={`${fieldId}-title`}
            name="title"
            maxLength={TITLE_MAX_LENGTH}
            placeholder="例: 企画書を書く"
            aria-invalid={error ? true : undefined}
            autoFocus
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${fieldId}-description`}>説明</FieldLabel>
          <Textarea
            id={`${fieldId}-description`}
            name="description"
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={2}
            placeholder="任意"
          />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={close} disabled={pending}>
            キャンセル
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            追加
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
