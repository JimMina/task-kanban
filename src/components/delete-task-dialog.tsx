"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { DeleteTaskAction } from "@/lib/tasks/action-types";
import type { Task } from "@/lib/tasks/validation";

type DeleteTaskDialogProps = {
  task: Task;
  deleteTaskAction: DeleteTaskAction;
  onDeleted: (id: string) => void;
  onCancel: () => void;
};

// タスク削除の確認ダイアログ（表示中だけマウントする。削除中・エラーの状態はここで持つ）
export function DeleteTaskDialog({
  task,
  deleteTaskAction,
  onDeleted,
  onCancel,
}: DeleteTaskDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleConfirm() {
    setPending(true);
    setError(null);
    const result = await deleteTaskAction(task.id);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onDeleted(result.data.id);
  }

  return (
    <ConfirmDialog
      title="タスクを削除しますか？"
      message={`「${task.title}」を削除します。この操作は取り消せません。`}
      confirmLabel="削除する"
      error={error}
      pending={pending}
      onConfirm={handleConfirm}
      onCancel={onCancel}
    />
  );
}
