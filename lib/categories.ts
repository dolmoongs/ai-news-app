import { and, asc, count, eq, sql } from "drizzle-orm";

import { keywordCondition } from "@/lib/articles";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { articles, categories } from "@/lib/db/schema";

/**
 * 필터 칩에 쓸 카테고리 목록(등록 순서)과 칩마다 표시할 기사 수.
 * 검색어가 있으면 그 검색어에 맞는 기사만 센다. 맞는 기사가 없는 카테고리도 0건으로 목록에 남는다.
 */
export async function getCategoriesWithCounts(keyword = "") {
  await requireUser();

  const match = keywordCondition(keyword);

  const [rows, [totals]] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        articleCount: count(articles.id),
      })
      .from(categories)
      // 검색 조건을 WHERE가 아니라 조인 조건에 넣어야 0건인 카테고리가 빠지지 않는다.
      .leftJoin(articles, and(eq(articles.categoryId, categories.id), match))
      .groupBy(categories.id)
      .orderBy(asc(categories.id)),
    db
      .select({
        total: count(),
        uncategorized: sql<number>`count(*) filter (where ${articles.categoryId} is null)`.mapWith(
          Number,
        ),
      })
      .from(articles)
      .where(match),
  ]);

  return { categories: rows, total: totals.total, uncategorized: totals.uncategorized };
}
