import { Suspense } from "react";
import { LayoutDashboard } from "lucide-react";
import { BoardSkeleton } from "@/components/board-skeleton";
import { TaskBoardLoader } from "@/components/task-board-loader";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10">
      <header className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-gold shadow-sm">
          <LayoutDashboard className="size-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">タスクボード</h1>
          <p className="text-sm text-muted-foreground">
            タスクをステータスごとに整理して、進み具合をひと目で確認できます
          </p>
        </div>
      </header>
      <Suspense fallback={<BoardSkeleton />}>
        <TaskBoardLoader />
      </Suspense>
    </main>
  );
}
