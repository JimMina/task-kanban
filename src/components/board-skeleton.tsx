import { Skeleton } from "@/components/ui/skeleton";

// 読み込み中に表示する3列分の骨組み
export function BoardSkeleton() {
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
