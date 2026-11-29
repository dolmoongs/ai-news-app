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

export function categoryHref(filter: CategoryFilter): string {
  return filter === "all" ? "/dashboard" : `/dashboard?category=${filter}`;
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
