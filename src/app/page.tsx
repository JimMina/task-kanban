import { Suspense } from "react";
import { LayoutDashboard } from "lucide-react";
import { TaskBoardLoader } from "@/components/task-board-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10">
      <header className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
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

// 読み込み中に表示する3列分の骨組み
function BoardSkeleton() {
  return (
    <div role="status" aria-label="読み込み中" className="grid items-start gap-4 md:grid-cols-3">
      {[0, 1, 2].map((column) => (
        <div key={column} className="flex flex-col gap-2.5 rounded-2xl border bg-muted/40 p-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}
