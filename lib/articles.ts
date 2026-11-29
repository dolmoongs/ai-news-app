import { count, desc, eq, isNull, sql } from "drizzle-orm";

import { requireUser } from "@/lib/auth";
import type { CategoryFilter } from "@/lib/categories";
import { db } from "@/lib/db";
import { articles, categories, type ArticleSource } from "@/lib/db/schema";

export const sourceLabels: Record<ArticleSource, string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

/** 대시보드 한 페이지에 보여 줄 카드 수(데스크톱 3열 × 3줄). */
export const ARTICLES_PER_PAGE = 9;

export type ArticlePage = Awaited<ReturnType<typeof getArticles>>;
export type ArticleListItem = ArticlePage["items"][number];

/**
 * 대시보드에 보여 줄 기사 한 페이지. 발행일 최신순이고, 발행일이 없는 기사는 맨 뒤에 둔다.
 * categoryName이 null이면 '미분류'다.
 * 없는 페이지를 요청하면 마지막 페이지를 돌려준다.
 */
export async function getArticles(filter: CategoryFilter = "all", requestedPage = 1) {
  await requireUser();

  const where =
    filter === "all"
      ? undefined
      : filter === "uncategorized"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  const [{ total }] = await db.select({ total: count() }).from(articles).where(where);
  const pageCount = Math.max(1, Math.ceil(total / ARTICLES_PER_PAGE));
  const page = Math.min(Math.max(1, requestedPage), pageCount);

  const items = await db
    .select({
      id: articles.id,
      source: articles.source,
      url: articles.url,
      imageUrl: articles.imageUrl,
      publishedAt: articles.publishedAt,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      notionPageId: articles.notionPageId,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(where)
    .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id))
    .limit(ARTICLES_PER_PAGE)
    .offset((page - 1) * ARTICLES_PER_PAGE);

  return { items, total, page, pageCount };
}
