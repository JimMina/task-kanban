"use client";

import { type FormEvent, useId, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { ActionResult } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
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
    <article aria-label={task.title}>
      <Card
        size="sm"
        className="px-3 shadow-xs transition-shadow hover:shadow-md"
      >
        {isEditing ? (
          <form aria-label="タスクを編集" onSubmit={handleSubmit}>
            <FieldGroup className="gap-3">
              <Field data-invalid={error ? true : undefined}>
                <FieldLabel htmlFor={`${fieldId}-title`}>タイトル</FieldLabel>
                <Input
                  id={`${fieldId}-title`}
                  name="title"
                  defaultValue={task.title}
                  maxLength={TITLE_MAX_LENGTH}
                  aria-invalid={error ? true : undefined}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${fieldId}-description`}>説明</FieldLabel>
                <Textarea
                  id={`${fieldId}-description`}
                  name="description"
                  defaultValue={task.description}
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  rows={3}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${fieldId}-status`}>ステータス</FieldLabel>
                <NativeSelect
                  id={`${fieldId}-status`}
                  name="status"
                  defaultValue={task.status}
                  className="w-full"
                >
                  {TASK_STATUSES.map((status) => (
                    <NativeSelectOption key={status.value} value={status.value}>
                      {status.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              {error && <FieldError>{error}</FieldError>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={closeEditor} disabled={pending}>
                  キャンセル
                </Button>
                <Button type="submit" size="sm" disabled={pending}>
                  保存
                </Button>
              </div>
            </FieldGroup>
          </form>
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
