"use server";

import { inArray } from "drizzle-orm";
import { refresh } from "next/cache";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { articles, type NewArticle } from "@/lib/db/schema";
import { FEEDS, fetchFeed, type FeedArticle } from "@/lib/feeds";

export type FetchNewsResult =
  | { status: "ok"; added: number; failedFeeds: string[] }
  | { status: "error" };

/**
 * [뉴스 가져오기] 버튼의 서버 액션(PRD FETCH-2, FETCH-3).
 * 두 피드를 동시에 읽고, DB에 없는 URL의 기사만 저장한다.
 * 아직 Claude 처리 전이라 titleKo·summaryKo에는 원문 제목과 RSS 요약을 임시로 넣는다.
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
    const unique = [...new Map(fetched.map((article) => [article.url, article])).values()];
    if (unique.length === 0) {
      return { status: "ok", added: 0, failedFeeds };
    }

    const existing = await db
      .select({ url: articles.url })
      .from(articles)
      .where(
        inArray(
          articles.url,
          unique.map((article) => article.url),
        ),
      );
    const existingUrls = new Set(existing.map((row) => row.url));

    const rows: NewArticle[] = unique
      .filter((article) => !existingUrls.has(article.url))
      .map((article) => ({
        source: article.source,
        url: article.url,
        originalTitle: article.originalTitle,
        author: article.author,
        imageUrl: article.imageUrl,
        publishedAt: article.publishedAt,
        // Claude 번역·요약 전까지 쓰는 임시 값.
        titleKo: article.originalTitle,
        summaryKo: article.summary,
      }));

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

    if (added > 0) {
      // 카드 목록과 칩 개수를 다시 그린다.
      refresh();
    }
    return { status: "ok", added, failedFeeds };
  } catch (error) {
    console.error("뉴스 가져오기 실패", error);
    return { status: "error" };
  }
}
