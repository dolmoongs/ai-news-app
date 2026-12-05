import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoryFilter, CategoryFilterSkeleton } from "@/components/CategoryFilter";
import { FetchNewsButton } from "@/components/FetchNewsButton";
import { FetchNewsProvider } from "@/components/FetchNewsProvider";
import {
  NewsEmptyState,
  NewsList,
  NewsListSkeleton,
  SearchSummary,
  type EmptyReason,
} from "@/components/NewsList";
import { NewsCountBadge, NewsCountBadgeSkeleton } from "@/components/NewsCountBadge";
import { Pagination } from "@/components/Pagination";
import { SearchForm, SearchFormSkeleton } from "@/components/SearchForm";
import { getArticles } from "@/lib/articles";
import { getCategoriesWithCounts } from "@/lib/categories";
import {
  dashboardHref,
  parseCategoryFilter,
  parseKeyword,
  parsePage,
  type DashboardQuery,
} from "@/lib/dashboard-url";

export const metadata: Metadata = {
  title: "대시보드 | AI 뉴스 수집기",
};

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    // [뉴스 가져오기] 버튼과 카드 목록이 가져오기 진행 상태를 함께 본다.
    <FetchNewsProvider>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
        {/* 제목과 가져오기 버튼은 요청마다 달라지지 않으므로 정적 셸에 들어간다. */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-semibold tracking-tight">최신 AI 뉴스</h1>
              {/* 총 뉴스 수는 로그인 확인과 DB 조회를 하므로 따로 스트리밍한다. */}
              <Suspense fallback={<NewsCountBadgeSkeleton />}>
                <NewsCountBadge />
              </Suspense>
            </div>
            <p className="text-sm break-keep text-muted-foreground">
              TechCrunch와 The Verge의 AI 기사를 한국어로 요약했습니다.
            </p>
          </div>
          <FetchNewsButton />
        </div>

        {/* 검색창은 주소를 브라우저에서 읽는다(useSearchParams). 미리 렌더링할 때는 자리 표시만 그린다. */}
        <Suspense fallback={<SearchFormSkeleton />}>
          <SearchForm />
        </Suspense>

        <Suspense
          fallback={
            <>
              <CategoryFilterSkeleton />
              <NewsListSkeleton />
            </>
          }
        >
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </main>
    </FetchNewsProvider>
  );
}

// URL 쿼리, 로그인 확인, DB 조회를 하므로 요청마다 렌더링된다. 반드시 <Suspense> 안에 둔다.
async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const params = await searchParams;
  const query: DashboardQuery = {
    filter: parseCategoryFilter(params.category),
    keyword: parseKeyword(params.q),
  };
  const [{ categories, total, uncategorized }, articlePage] = await Promise.all([
    getCategoriesWithCounts(query.keyword),
    getArticles(query, parsePage(params.page)),
  ]);

  // 검색어만 지우고 고른 카테고리는 남긴 주소.
  const clearSearchHref = dashboardHref({ ...query, keyword: "" });
  // 검색 중이면 total도 검색 결과 수이므로, 검색 여부를 먼저 본다.
  const emptyReason: EmptyReason = query.keyword
    ? { kind: "search", keyword: query.keyword, clearHref: clearSearchHref }
    : total > 0
      ? { kind: "category" }
      : { kind: "none" };

  return (
    <>
      <CategoryFilter
        categories={categories}
        total={total}
        uncategorized={uncategorized}
        query={query}
      />
      {articlePage.items.length > 0 ? (
        <>
          {query.keyword && (
            <SearchSummary
              keyword={query.keyword}
              count={articlePage.total}
              clearHref={clearSearchHref}
            />
          )}
          <NewsList articles={articlePage.items} />
          <Pagination query={query} page={articlePage.page} pageCount={articlePage.pageCount} />
        </>
      ) : (
        <NewsEmptyState reason={emptyReason} />
      )}
    </>
  );
}
