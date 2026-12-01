import { and, count, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";

import { requireUser } from "@/lib/auth";
import type { DashboardQuery } from "@/lib/dashboard-url";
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
 * 검색어에 맞는 기사만 고르는 조건. 검색어가 비어 있으면 undefined(조건 없음)다.
 * 공백으로 나눈 단어가 모두 들어 있어야 맞는 기사로 본다. 단어마다 한국어 제목, 한국어 요약, 원제 중
 * 어디에 있어도 되고, 대소문자는 가리지 않는다.
 */
export function keywordCondition(keyword: string): SQL | undefined {
  const words = keyword.split(" ").filter(Boolean);
  if (words.length === 0) return undefined;

  return and(
    ...words.map((word) => {
      const pattern = `%${escapeLikePattern(word)}%`;
      return or(
        ilike(articles.titleKo, pattern),
        ilike(articles.summaryKo, pattern),
        ilike(articles.originalTitle, pattern),
      );
    }),
  );
}

// LIKE 패턴에서 특별한 뜻을 가진 \, %, _를 글자 그대로 찾게 한다(PostgreSQL LIKE의 기본 이스케이프 문자는 \).
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * 지금까지 수집한 뉴스의 총 개수(PRD LIST-10). 카테고리 필터와 검색어와 상관없이 전체를 센다.
 * 세지 못하면 null을 돌려준다. 그러면 대시보드는 개수 배지만 빼고 나머지 화면을 그대로 보여 준다.
 */
export async function countAllArticles(): Promise<number | null> {
  await requireUser();

  try {
    const [{ total }] = await db.select({ total: count() }).from(articles);
    return total;
  } catch (error) {
    console.error("뉴스 개수 조회 실패", error);
    return null;
  }
}

/**
 * 대시보드에 보여 줄 기사 한 페이지. 카테고리 필터와 검색어를 함께 적용한다.
 * 발행일 최신순이고, 발행일이 없는 기사는 맨 뒤에 둔다. categoryName이 null이면 '미분류'다.
 * 없는 페이지를 요청하면 마지막 페이지를 돌려준다.
 */
export async function getArticles({ filter, keyword }: DashboardQuery, requestedPage = 1) {
  await requireUser();

  const where = and(
    filter === "all"
      ? undefined
      : filter === "uncategorized"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter),
    keywordCondition(keyword),
  );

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
