import type { Task } from "@/lib/tasks/validation";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

// フォームの送信先になる Server Action の型（追加は FormData だけ、編集は id を束縛して渡す）
export type TaskSubmitAction = (formData: FormData) => Promise<ActionResult<Task>>;

// Client Components が props で受け取る Server Actions の型
export type CreateTaskAction = TaskSubmitAction;
export type UpdateTaskAction = (id: string, formData: FormData) => Promise<ActionResult<Task>>;
export type DeleteTaskAction = (id: string) => Promise<ActionResult<{ id: string }>>;
