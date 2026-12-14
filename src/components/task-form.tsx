"use client";

import { type FormEvent, useId, useState } from "react";
import type { ActionResult } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  DESCRIPTION_MAX_LENGTH,
  TASK_STATUSES,
  TITLE_MAX_LENGTH,
  type Task,
  type TaskInput,
  validateTaskInput,
} from "@/lib/tasks/validation";

type TaskFormProps = {
  ariaLabel: string;
  submitLabel: string;
  defaultValues?: Partial<TaskInput>;
  // false のときはステータスを hidden で送る（追加フォームは列のステータスで固定）
  showStatusSelect?: boolean;
  titlePlaceholder?: string;
  descriptionPlaceholder?: string;
  descriptionRows?: number;
  autoFocus?: boolean;
  className?: string;
  onSubmit: (formData: FormData) => Promise<ActionResult<Task>>;
  onSuccess: (task: Task) => void;
  onCancel: () => void;
};

// タスクの追加・編集で共通のフォーム（入力チェック・送信中・エラー表示をまとめて扱う）
export function TaskForm({
  ariaLabel,
  submitLabel,
  defaultValues = {},
  showStatusSelect = false,
  titlePlaceholder,
  descriptionPlaceholder,
  descriptionRows = 3,
  autoFocus,
  className,
  onSubmit,
  onSuccess,
  onCancel,
}: TaskFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fieldId = useId();
  const status = defaultValues.status ?? "todo";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const validation = validateTaskInput(formData);
    if (!validation.ok) {
      setError(Object.values(validation.errors).join(" "));
      return;
    }

    setPending(true);
    const result = await onSubmit(formData);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    onSuccess(result.data);
  }

  return (
    <form aria-label={ariaLabel} onSubmit={handleSubmit} className={className}>
      {!showStatusSelect && <input type="hidden" name="status" value={status} />}
      <FieldGroup className="gap-3">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor={`${fieldId}-title`}>タイトル</FieldLabel>
          <Input
            id={`${fieldId}-title`}
            name="title"
            defaultValue={defaultValues.title}
            maxLength={TITLE_MAX_LENGTH}
            placeholder={titlePlaceholder}
            aria-invalid={error ? true : undefined}
            autoFocus={autoFocus}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${fieldId}-description`}>説明</FieldLabel>
          <Textarea
            id={`${fieldId}-description`}
            name="description"
            defaultValue={defaultValues.description}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={descriptionRows}
            placeholder={descriptionPlaceholder}
          />
        </Field>
        {showStatusSelect && (
          <Field>
            <FieldLabel htmlFor={`${fieldId}-status`}>ステータス</FieldLabel>
            <NativeSelect
              id={`${fieldId}-status`}
              name="status"
              defaultValue={status}
              className="w-full"
            >
              {TASK_STATUSES.map((option) => (
                <NativeSelectOption key={option.value} value={option.value}>
                  {option.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
        {error && <FieldError>{error}</FieldError>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={pending}>
            キャンセル
          </Button>
          <Button type="submit" size="sm" disabled={pending}>
            {submitLabel}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
