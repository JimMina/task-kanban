"use client";

import { AddTaskForm } from "@/components/add-task-form";
import { TaskCard } from "@/components/task-card";
import { Badge } from "@/components/ui/badge";
import type { CreateTaskAction, UpdateTaskAction } from "@/lib/tasks/action-types";
import type { Task, TaskStatus } from "@/lib/tasks/validation";
import { cn } from "@/lib/utils";

// 列見出しの色の丸（ステータスごと）
const STATUS_DOT_CLASS: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-gold",
  done: "bg-primary",
};

type KanbanColumnProps = {
  status: TaskStatus;
  label: string;
  tasks: Task[];
  createTaskAction: CreateTaskAction;
  updateTaskAction: UpdateTaskAction;
  onCreated: (task: Task) => void;
  onUpdated: (task: Task) => void;
  onDeleteRequest: (task: Task) => void;
};

// 1つのステータスの列（見出し・カード一覧・追加フォーム）
export function KanbanColumn({
  status,
  label,
  tasks,
  createTaskAction,
  updateTaskAction,
  onCreated,
  onUpdated,
  onDeleteRequest,
}: KanbanColumnProps) {
  return (
    <section
      aria-label={label}
      className="flex flex-col gap-2.5 rounded-2xl border bg-muted/40 p-3"
    >
      <h2 className="flex items-center gap-2 px-1 py-0.5 text-sm font-semibold">
        <span
          aria-hidden="true"
          className={cn("size-2.5 rounded-full", STATUS_DOT_CLASS[status])}
        />
        {label}
        <Badge
          variant="secondary"
          className="ml-auto tabular-nums"
          aria-label={`${tasks.length}件`}
        >
          {tasks.length}
        </Badge>
      </h2>
      {tasks.length === 0 ? (
        <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          タスクはありません
        </p>
      ) : (
        tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            updateTaskAction={updateTaskAction}
            onUpdated={onUpdated}
            onDeleteRequest={onDeleteRequest}
          />
        ))
      )}
      <AddTaskForm
        status={status}
        statusLabel={label}
        createTaskAction={createTaskAction}
        onCreated={onCreated}
      />
    </section>
  );
}
