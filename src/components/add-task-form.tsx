"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TaskForm } from "@/components/task-form";
import { Button } from "@/components/ui/button";
import type { CreateTaskAction } from "@/lib/tasks/action-types";
import type { Task, TaskStatus } from "@/lib/tasks/validation";

type AddTaskFormProps = {
  status: TaskStatus;
  statusLabel: string;
  createTaskAction: CreateTaskAction;
  onCreated: (task: Task) => void;
};

// 列ごとの追加フォーム（ボタンで開閉し、その列のステータスで追加する）
export function AddTaskForm({
  status,
  statusLabel,
  createTaskAction,
  onCreated,
}: AddTaskFormProps) {
  const [isOpen, setIsOpen] = useState(false);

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
    <TaskForm
      ariaLabel={`${statusLabel}にタスクを追加`}
      submitLabel="追加"
      defaultValues={{ status }}
      titlePlaceholder="例: 企画書を書く"
      descriptionPlaceholder="任意"
      descriptionRows={2}
      autoFocus
      className="rounded-xl bg-card p-3 text-card-foreground shadow-xs ring-1 ring-foreground/10"
      onSubmit={createTaskAction}
      onSuccess={(task) => {
        onCreated(task);
        setIsOpen(false);
      }}
      onCancel={() => setIsOpen(false)}
    />
  );
}
