"use client";

import { useState } from "react";
import { DeleteTaskDialog } from "@/components/delete-task-dialog";
import { KanbanColumn } from "@/components/kanban-column";
import type {
  CreateTaskAction,
  DeleteTaskAction,
  UpdateTaskAction,
} from "@/lib/tasks/action-types";
import { TASK_STATUSES, type Task } from "@/lib/tasks/validation";

type KanbanBoardProps = {
  initialTasks: Task[];
  createTaskAction: CreateTaskAction;
  updateTaskAction: UpdateTaskAction;
  deleteTaskAction: DeleteTaskAction;
};

// タスク一覧の state を持ち、3つの列と削除ダイアログを組み立てる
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

  function handleCreated(created: Task) {
    setTasks((current) => [...current, created]);
  }

  function handleUpdated(updated: Task) {
    setTasks((current) =>
      current.map((task) => (task.id === updated.id ? updated : task)),
    );
  }

  function handleDeleted(id: string) {
    setTasks((current) => current.filter((task) => task.id !== id));
    setDeleteTarget(null);
  }

  return (
    <>
      <div className="grid items-start gap-4 md:grid-cols-3">
        {TASK_STATUSES.map((status) => (
          <KanbanColumn
            key={status.value}
            status={status.value}
            label={status.label}
            tasks={tasks.filter((task) => task.status === status.value)}
            createTaskAction={createTaskAction}
            updateTaskAction={updateTaskAction}
            onCreated={handleCreated}
            onUpdated={handleUpdated}
            onDeleteRequest={setDeleteTarget}
          />
        ))}
      </div>
      {deleteTarget && (
        <DeleteTaskDialog
          key={deleteTarget.id}
          task={deleteTarget}
          deleteTaskAction={deleteTaskAction}
          onDeleted={handleDeleted}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
