import Link from "next/link";
import { Newspaper } from "lucide-react";

import { FetchingNewsItems, ReplaceWhileFetching } from "@/components/FetchingNewsCards";
import { NewsCard } from "@/components/NewsCard";
import { NewsCardSkeleton } from "@/components/NewsCardSkeleton";
import { ARTICLES_PER_PAGE, type ArticleListItem } from "@/lib/articles";
import { DASHBOARD_PATH } from "@/lib/dashboard-url";

// 데스크톱에서 첫 줄에 놓이는 카드 수.
const FIRST_ROW_COUNT = 3;
const GRID_CLASS_NAME = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6";
const TEXT_LINK_CLASS_NAME =
  "rounded-sm text-sm text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

/** 검색 중일 때 카드 목록 위에 보여 주는 결과 수와 [검색 지우기]. */
export function SearchSummary({
  keyword,
  count,
  clearHref,
}: {
  keyword: string;
  count: number;
  clearHref: string;
}) {
  return (
    <p role="status" className="text-sm break-keep text-muted-foreground">
      <span className="font-medium wrap-anywhere text-foreground">&apos;{keyword}&apos;</span> 검색
      결과 <span className="tabular-nums">{count}</span>건
      <span aria-hidden className="mx-1.5">
        ·
      </span>
      <Link href={clearHref} scroll={false} className={TEXT_LINK_CLASS_NAME}>
        검색 지우기
      </Link>
    </p>
  );
}

export function NewsList({ articles }: { articles: ArticleListItem[] }) {
  return (
    <ul className={GRID_CLASS_NAME}>
      <FetchingNewsItems />
      {articles.map((article, index) => (
        <li key={article.id}>
          {/* 데스크톱 첫 줄까지는 바로 보이므로 이미지를 먼저 불러온다. */}
          <NewsCard article={article} eagerImage={index < FIRST_ROW_COUNT} />
        </li>
      ))}
    </ul>
  );
}

/**
 * 보여 줄 기사가 없는 이유.
 * - none: 기사가 하나도 없다.
 * - category: 기사는 있지만 고른 카테고리에 해당하는 것이 없다.
 * - search: 검색어에 맞는 기사가 없다. clearHref는 검색어만 지운 주소다.
 */
export type EmptyReason =
  { kind: "none" } | { kind: "category" } | { kind: "search"; keyword: string; clearHref: string };

/** 보여 줄 기사가 없을 때의 안내. 뉴스를 가져오는 중에는 자리 표시 카드로 바꾼다. */
export function NewsEmptyState({ reason }: { reason: EmptyReason }) {
  return (
    <ReplaceWhileFetching
      replacement={
        <ul className={GRID_CLASS_NAME}>
          <FetchingNewsItems />
        </ul>
      }
    >
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <Newspaper className="size-6 text-muted-foreground" aria-hidden />
        </div>
        {reason.kind === "search" ? (
          <>
            <p className="font-medium break-keep wrap-anywhere">
              &apos;{reason.keyword}&apos;에 해당하는 기사가 없습니다.
            </p>
            <Link href={reason.clearHref} scroll={false} className={TEXT_LINK_CLASS_NAME}>
              검색 지우기
            </Link>
          </>
        ) : reason.kind === "category" ? (
          <>
            <p className="font-medium break-keep">이 카테고리에 해당하는 기사가 없습니다.</p>
            <Link href={DASHBOARD_PATH} scroll={false} className={TEXT_LINK_CLASS_NAME}>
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
    </ReplaceWhileFetching>
  );
}

// 목록을 불러오는 동안 보여 줄 카드 모양 자리 표시.
export function NewsListSkeleton() {
  return (
    <div role="status" className={GRID_CLASS_NAME}>
      <span className="sr-only">뉴스를 불러오는 중…</span>
      {Array.from({ length: ARTICLES_PER_PAGE }, (_, i) => (
        <NewsCardSkeleton key={i} />
      ))}
    </div>
  );
}
