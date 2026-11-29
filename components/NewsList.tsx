import Link from "next/link";
import { Newspaper } from "lucide-react";

import { NewsCard } from "@/components/NewsCard";
import { Skeleton } from "@/components/ui/skeleton";
import type { ArticleListItem } from "@/lib/articles";

const gridClassName = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6";

export function NewsList({ articles }: { articles: ArticleListItem[] }) {
  return (
    <ul className={gridClassName}>
      {articles.map((article, index) => (
        <li key={article.id}>
          {/* 데스크톱 첫 줄(3개)까지는 바로 보이므로 이미지를 먼저 불러온다. */}
          <NewsCard article={article} eagerImage={index < 3} />
        </li>
      ))}
    </ul>
  );
}

/**
 * 보여 줄 기사가 없을 때의 안내.
 * filtered가 true면 기사는 있지만 고른 카테고리에 해당하는 것이 없는 경우다.
 */
export function NewsEmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Newspaper className="size-6 text-muted-foreground" aria-hidden />
      </div>
      {filtered ? (
        <>
          <p className="font-medium break-keep">이 카테고리에 해당하는 기사가 없습니다.</p>
          <Link
            href="/dashboard"
            scroll={false}
            className="rounded-sm text-sm text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            전체 보기
          </Link>
        </>
      ) : (
        <>
          <p className="font-medium">아직 뉴스가 없습니다</p>
          <p className="text-sm break-keep text-muted-foreground">
            [뉴스 가져오기]를 눌러 시작하세요.
          </p>
        </>
      )}
    </div>
  );
}

// 목록을 불러오는 동안 보여 줄 카드 모양 자리 표시.
export function NewsListSkeleton() {
  return (
    <div role="status" className={gridClassName}>
      <span className="sr-only">뉴스를 불러오는 중…</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex flex-col overflow-hidden rounded-xl ring-1 ring-foreground/10"
        >
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="flex flex-col gap-3 p-5">
            <Skeleton className="h-5 w-40" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-2/3" />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
