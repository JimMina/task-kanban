import type { ActionResult } from "@/app/actions";
import type { Task } from "@/lib/tasks/validation";

// Client Components が props で受け取る Server Actions の型
export type CreateTaskAction = (formData: FormData) => Promise<ActionResult<Task>>;
export type UpdateTaskAction = (id: string, formData: FormData) => Promise<ActionResult<Task>>;
export type DeleteTaskAction = (id: string) => Promise<ActionResult<{ id: string }>>;
