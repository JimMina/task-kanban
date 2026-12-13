import { createTask, deleteTask, updateTask } from "@/app/actions";
import { KanbanBoard } from "@/components/kanban-board";
import { createClient } from "@/lib/supabase/server";
import { type Task, toTask } from "@/lib/tasks/validation";

// Supabase からタスク一覧を取得してカンバンに渡す（Server Component）
export async function TaskBoardLoader() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select()
    .order("created_at", { ascending: true });

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
      >
        タスクの読み込みに失敗しました。時間をおいて再読み込みしてください。
      </p>
    );
  }

  const tasks = data.map(toTask).filter((task): task is Task => task !== null);

  return (
    <KanbanBoard
      initialTasks={tasks}
      createTaskAction={createTask}
      updateTaskAction={updateTask}
      deleteTaskAction={deleteTask}
    />
  );
}
