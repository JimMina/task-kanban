"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { TaskForm } from "@/components/task-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { UpdateTaskAction } from "@/lib/tasks/action-types";
import type { Task } from "@/lib/tasks/validation";

type TaskCardProps = {
  task: Task;
  updateTaskAction: UpdateTaskAction;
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

  return (
    <article aria-label={task.title}>
      <Card
        size="sm"
        className="px-3 shadow-xs transition-shadow hover:shadow-md"
      >
        {isEditing ? (
          <TaskForm
            ariaLabel="タスクを編集"
            submitLabel="保存"
            defaultValues={task}
            showStatusSelect
            onSubmit={(formData) => updateTaskAction(task.id, formData)}
            onSuccess={(updated) => {
              onUpdated(updated);
              setIsEditing(false);
            }}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="font-medium break-words">{task.title}</h3>
              {task.description && (
                <p className="mt-1 text-sm whitespace-pre-wrap break-words text-muted-foreground">
                  {task.description}
                </p>
              )}
            </div>
            <div className="-mt-0.5 -mr-1 flex shrink-0 gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="編集"
                className="text-muted-foreground"
                onClick={() => setIsEditing(true)}
              >
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="削除"
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                onClick={() => onDeleteRequest(task)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </article>
  );
}
