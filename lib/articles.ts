import { desc, eq, isNull, sql } from "drizzle-orm";

import { requireUser } from "@/lib/auth";
import type { CategoryFilter } from "@/lib/categories";
import { db } from "@/lib/db";
import { articles, categories, type ArticleSource } from "@/lib/db/schema";

export const sourceLabels: Record<ArticleSource, string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

export type ArticleListItem = Awaited<ReturnType<typeof getArticles>>[number];

/**
 * 대시보드에 보여 줄 기사 목록. 발행일 최신순이고, 발행일이 없는 기사는 맨 뒤에 둔다.
 * categoryName이 null이면 '미분류'다.
 */
export async function getArticles(filter: CategoryFilter = "all") {
  await requireUser();

  const where =
    filter === "all"
      ? undefined
      : filter === "uncategorized"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  return db
    .select({
      id: articles.id,
      source: articles.source,
      url: articles.url,
      imageUrl: articles.imageUrl,
      publishedAt: articles.publishedAt,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(where)
    .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id));
}
