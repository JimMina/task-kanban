"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  type Task,
  type TaskInputErrors,
  toTask,
  validateTaskInput,
} from "@/lib/tasks/validation";

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

const MISSING_ID_ERROR = "タスクが指定されていません";

function joinErrors(errors: TaskInputErrors) {
  return Object.values(errors).join(" ");
}

export async function createTask(formData: FormData): Promise<ActionResult<Task>> {
  const validation = validateTaskInput(formData);
  if (!validation.ok) {
    return { ok: false, error: joinErrors(validation.errors) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert(validation.data)
    .select()
    .single();
  const task = data ? toTask(data) : null;
  if (error || !task) {
    return { ok: false, error: "タスクの追加に失敗しました" };
  }

  refresh();
  return { ok: true, data: task };
}

export async function updateTask(
  id: string,
  formData: FormData,
): Promise<ActionResult<Task>> {
  if (!id) {
    return { ok: false, error: MISSING_ID_ERROR };
  }
  const validation = validateTaskInput(formData);
  if (!validation.ok) {
    return { ok: false, error: joinErrors(validation.errors) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update(validation.data)
    .eq("id", id)
    .select()
    .single();
  const task = data ? toTask(data) : null;
  if (error || !task) {
    return { ok: false, error: "タスクの更新に失敗しました" };
  }

  refresh();
  return { ok: true, data: task };
}

export async function deleteTask(id: string): Promise<ActionResult<{ id: string }>> {
  if (!id) {
    return { ok: false, error: MISSING_ID_ERROR };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) {
    return { ok: false, error: "タスクの削除に失敗しました" };
  }

  refresh();
  return { ok: true, data: { id } };
}
