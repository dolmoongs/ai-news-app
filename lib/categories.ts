import { asc, count, eq, sql } from "drizzle-orm";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { articles, categories } from "@/lib/db/schema";

/** 대시보드 필터. "all"은 전체, "uncategorized"는 미분류, 숫자는 카테고리 ID다. */
export type CategoryFilter = "all" | "uncategorized" | number;

const UNCATEGORIZED = "uncategorized";

/** URL 쿼리 `?category=`를 필터로 바꾼다. 알 수 없는 값이면 전체로 본다. */
export function parseCategoryFilter(value: string | string[] | undefined): CategoryFilter {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === UNCATEGORIZED) return "uncategorized";
  if (raw && /^\d+$/.test(raw)) {
    const id = Number(raw);
    if (Number.isSafeInteger(id) && id > 0) return id;
  }
  return "all";
}

/** URL 쿼리 `?page=`를 페이지 번호로 바꾼다. 알 수 없는 값이면 1페이지로 본다. */
export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw && /^\d+$/.test(raw)) {
    const page = Number(raw);
    if (Number.isSafeInteger(page) && page > 0) return page;
  }
  return 1;
}

/** 대시보드 주소. 1페이지는 `?page=`를 생략한다. */
export function dashboardHref(filter: CategoryFilter, page = 1): string {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("category", String(filter));
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}

/** 카테고리 칩 주소. 카테고리를 바꾸면 1페이지부터 보여 준다. */
export function categoryHref(filter: CategoryFilter): string {
  return dashboardHref(filter);
}

/** 필터 칩에 쓸 카테고리 목록(등록 순서)과 칩마다 표시할 기사 수. */
export async function getCategoriesWithCounts() {
  await requireUser();

  const [rows, [totals]] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        articleCount: count(articles.id),
      })
      .from(categories)
      .leftJoin(articles, eq(articles.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.id)),
    db
      .select({
        total: count(),
        uncategorized: sql<number>`count(*) filter (where ${articles.categoryId} is null)`.mapWith(
          Number,
        ),
      })
      .from(articles),
  ]);

  return { categories: rows, total: totals.total, uncategorized: totals.uncategorized };
}
