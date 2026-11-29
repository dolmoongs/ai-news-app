import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoryFilter, CategoryFilterSkeleton } from "@/components/CategoryFilter";
import { FetchNewsButton } from "@/components/FetchNewsButton";
import { NewsEmptyState, NewsList, NewsListSkeleton } from "@/components/NewsList";
import { Pagination } from "@/components/Pagination";
import { getArticles } from "@/lib/articles";
import { getCategoriesWithCounts, parseCategoryFilter, parsePage } from "@/lib/categories";

export const metadata: Metadata = {
  title: "대시보드 | AI 뉴스 수집기",
};

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      {/* 제목과 가져오기 버튼은 요청마다 달라지지 않으므로 정적 셸에 들어간다. */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">최신 AI 뉴스</h1>
          <p className="text-sm break-keep text-muted-foreground">
            TechCrunch와 The Verge의 AI 기사를 한국어로 요약했습니다.
          </p>
        </div>
        <FetchNewsButton />
      </div>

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
  );
}

// URL 쿼리, 로그인 확인, DB 조회를 하므로 요청마다 렌더링된다. 반드시 <Suspense> 안에 둔다.
async function DashboardContent({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const query = await searchParams;
  const filter = parseCategoryFilter(query.category);
  const [{ categories, total, uncategorized }, articlePage] = await Promise.all([
    getCategoriesWithCounts(),
    getArticles(filter, parsePage(query.page)),
  ]);

  return (
    <>
      <CategoryFilter
        categories={categories}
        total={total}
        uncategorized={uncategorized}
        active={filter}
      />
      {articlePage.items.length > 0 ? (
        <>
          <NewsList articles={articlePage.items} />
          <Pagination
            filter={filter}
            page={articlePage.page}
            pageCount={articlePage.pageCount}
          />
        </>
      ) : (
        <NewsEmptyState filtered={total > 0} />
      )}
    </>
  );
}
