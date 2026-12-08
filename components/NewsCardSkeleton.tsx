import { Skeleton } from "@/components/ui/skeleton";

/** 뉴스 카드 하나의 모양을 흉내 낸 자리 표시(썸네일, 메타 줄, 제목 2줄, 요약 3줄, 동작 영역). */
export function NewsCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-full flex-col overflow-hidden rounded-xl ring-1 ring-foreground/10"
    >
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="flex flex-col p-5">
        <Skeleton className="h-5 w-44" />
        <div className="mt-3 flex flex-col gap-2">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-2/3" />
        </div>
        <div className="mt-4 flex flex-col gap-2.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between border-t px-5 py-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-7 w-24" />
      </div>
    </div>
  );
}
