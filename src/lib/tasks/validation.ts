import type { Tables } from "@/types/database";

export const TASK_STATUSES = [
  { value: "todo", label: "未着手" },
  { value: "in_progress", label: "進行中" },
  { value: "done", label: "完了" },
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number]["value"];

export type Task = Omit<Tables<"tasks">, "status"> & { status: TaskStatus };

export type TaskInput = Pick<Task, "title" | "description" | "status">;

export type TaskInputErrors = Partial<Record<keyof TaskInput, string>>;

export type ValidationResult =
  | { ok: true; data: TaskInput }
  | { ok: false; errors: TaskInputErrors };

export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 1000;

export function isTaskStatus(value: string): value is TaskStatus {
  return TASK_STATUSES.some((status) => status.value === value);
}

// DB の行（status は string）を画面で扱う Task 型に変換する
export function toTask(row: Tables<"tasks">): Task | null {
  return isTaskStatus(row.status) ? { ...row, status: row.status } : null;
}

// DB の char_length と同じく、サロゲートペア（絵文字など）も1文字として数える
function countChars(value: string) {
  return [...value].length;
}

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function validateTaskInput(formData: FormData): ValidationResult {
  const title = getString(formData, "title").trim();
  const description = getString(formData, "description").trim();
  const status = getString(formData, "status") || "todo";

  const errors: TaskInputErrors = {};
  if (title.length === 0) {
    errors.title = "タイトルを入力してください";
  } else if (countChars(title) > TITLE_MAX_LENGTH) {
    errors.title = `タイトルは${TITLE_MAX_LENGTH}文字以内で入力してください`;
  }
  if (countChars(description) > DESCRIPTION_MAX_LENGTH) {
    errors.description = `説明は${DESCRIPTION_MAX_LENGTH}文字以内で入力してください`;
  }
  if (!isTaskStatus(status)) {
    errors.status = "ステータスが不正です";
  }

  if (Object.keys(errors).length > 0 || !isTaskStatus(status)) {
    return { ok: false, errors };
  }
  return { ok: true, data: { title, description, status } };
}
