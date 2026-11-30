"use server";

import { asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { refresh } from "next/cache";

import { requireUser } from "@/lib/auth";
import { processArticles, type ArticleInput } from "@/lib/claude";
import { db } from "@/lib/db";
import { articles, categories, type NewArticle } from "@/lib/db/schema";
import { ensureDefaultCategories } from "@/lib/default-categories";
import { FEEDS, fetchFeed, type FeedArticle } from "@/lib/feeds";

export type FetchNewsResult =
  | {
      status: "ok";
      // 새로 저장한 기사 수
      added: number;
      // 예전에 번역 없이 저장된 기사 중 이번에 번역한 수
      updated: number;
      // Claude 처리에 실패한 기사 수(다음 가져오기 때 다시 시도됨)
      failed: number;
      failedFeeds: string[];
    }
  | { status: "error" };

// 한 번에 다시 처리할 미처리 기사 수. 가져오기가 너무 오래 걸리지 않게 제한한다.
const MAX_REPROCESS = 20;

/**
 * [뉴스 가져오기] 버튼의 서버 액션(PRD FETCH-2~5, AI-1~7).
 * 두 피드를 동시에 읽고, DB에 없는 기사와 아직 번역하지 않은 기사를 Claude로 처리한다.
 * 처리에 성공한 기사만 저장하므로, 실패한 기사는 다음 가져오기 때 다시 시도된다.
 */
export async function fetchNews(): Promise<FetchNewsResult> {
  await requireUser();

  try {
    // 피드 하나가 실패해도 다른 피드는 계속 처리한다.
    const results = await Promise.allSettled(FEEDS.map((feed) => fetchFeed(feed)));

    const failedFeeds: string[] = [];
    const fetched: FeedArticle[] = [];
    results.forEach((result, i) => {
      if (result.status === "fulfilled") {
        fetched.push(...result.value);
      } else {
        console.error(`${FEEDS[i].label} 피드 가져오기 실패`, result.reason);
        failedFeeds.push(FEEDS[i].label);
      }
    });

    if (failedFeeds.length === FEEDS.length) {
      return { status: "error" };
    }

    // 같은 URL이 여러 번 나오면 처음 것만 쓴다.
    const fetchedByUrl = new Map(fetched.map((article) => [article.url, article]));
    const unique = [...fetchedByUrl.values()];

    const existingUrls = new Set<string>();
    if (unique.length > 0) {
      const existing = await db
        .select({ url: articles.url })
        .from(articles)
        .where(
          inArray(
            articles.url,
            unique.map((article) => article.url),
          ),
        );
      existing.forEach((row) => existingUrls.add(row.url));
    }
    const newArticles = unique.filter((article) => !existingUrls.has(article.url));

    // 예전에 Claude 없이 저장했거나 처리에 실패한 기사.
    const pending = await db
      .select({
        id: articles.id,
        url: articles.url,
        source: articles.source,
        originalTitle: articles.originalTitle,
        titleKo: articles.titleKo,
        summaryKo: articles.summaryKo,
      })
      .from(articles)
      .where(isNull(articles.aiProcessedAt))
      .orderBy(sql`${articles.publishedAt} desc nulls last`, desc(articles.id))
      .limit(MAX_REPROCESS);

    if (newArticles.length === 0 && pending.length === 0) {
      return { status: "ok", added: 0, updated: 0, failed: 0, failedFeeds };
    }

    const seeded = await ensureDefaultCategories();
    const categoryOptions = await db
      .select({ id: categories.id, name: categories.name, description: categories.description })
      .from(categories)
      .orderBy(asc(categories.id));

    const inputs: ArticleInput[] = [
      ...newArticles.map((article) => ({
        originalTitle: article.originalTitle,
        source: article.source,
        content: article.content,
      })),
      ...pending.map((row) => ({
        originalTitle: row.originalTitle ?? row.titleKo,
        source: row.source,
        // 이번 피드에 다시 나왔으면 긴 본문을, 아니면 저장해 둔 RSS 요약을 쓴다.
        content: fetchedByUrl.get(row.url)?.content ?? row.summaryKo,
      })),
    ];
    const processed = await processArticles(inputs, categoryOptions);
    const failed = processed.filter((item) => item === null).length;
    const now = new Date();

    const rows: NewArticle[] = [];
    newArticles.forEach((article, i) => {
      const result = processed[i];
      if (!result) return;
      rows.push({
        source: article.source,
        url: article.url,
        originalTitle: article.originalTitle,
        author: article.author,
        imageUrl: article.imageUrl,
        publishedAt: article.publishedAt,
        titleKo: result.titleKo,
        summaryKo: result.summaryKo,
        categoryId: result.categoryId,
        aiProcessedAt: now,
      });
    });

    let added = 0;
    if (rows.length > 0) {
      // 버튼을 동시에 두 번 눌러도 같은 URL이 두 번 들어가지 않게 한다.
      const inserted = await db
        .insert(articles)
        .values(rows)
        .onConflictDoNothing({ target: articles.url })
        .returning({ id: articles.id });
      added = inserted.length;
    }

    const updates = pending.flatMap((row, i) => {
      const result = processed[newArticles.length + i];
      if (!result) return [];
      return [
        db
          .update(articles)
          .set({
            titleKo: result.titleKo,
            summaryKo: result.summaryKo,
            categoryId: result.categoryId,
            aiProcessedAt: now,
          })
          .where(eq(articles.id, row.id))
          .returning({ id: articles.id }),
      ];
    });
    const updated = (await Promise.all(updates)).filter((rows) => rows.length > 0).length;

    if (seeded || added > 0 || updated > 0) {
      // 카드 목록과 칩(카테고리, 개수)을 다시 그린다.
      refresh();
    }
    return { status: "ok", added, updated, failed, failedFeeds };
  } catch (error) {
    console.error("뉴스 가져오기 실패", error);
    return { status: "error" };
  }
}

export type DeleteNewsResult = { status: "deleted" } | { status: "error" };

/**
 * 카드 오른쪽 위 [X] 버튼의 서버 액션(PRD LIST-9). 기사를 DB에서 지운다.
 * 노션에 저장한 페이지는 지우지 않는다.
 */
export async function deleteNews(articleId: number): Promise<DeleteNewsResult> {
  await requireUser();

  // 서버 액션은 누구나 호출할 수 있는 엔드포인트이므로 인자를 다시 확인한다.
  if (!Number.isSafeInteger(articleId) || articleId <= 0) {
    return { status: "error" };
  }

  try {
    // 다른 탭에서 이미 지웠으면 지울 행이 없지만, 화면만 맞추면 되므로 성공으로 본다.
    await db.delete(articles).where(eq(articles.id, articleId));

    // 카드가 사라지고 칩의 기사 수와 페이지 나누기도 맞도록 목록을 다시 그린다.
    refresh();
    return { status: "deleted" };
  } catch (error) {
    console.error("뉴스 삭제 실패", error);
    return { status: "error" };
  }
}
