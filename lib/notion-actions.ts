"use server";

import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";

import { sourceLabels } from "@/lib/articles";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { articles, categories } from "@/lib/db/schema";
import { createNotionPage } from "@/lib/notion-mcp";

export type SaveToNotionResult = { status: "saved" } | { status: "error" };

/**
 * 카드의 [뉴스 저장] 버튼 서버 액션(PRD NOTION-2~6).
 * 기사를 노션 데이터베이스에 페이지로 만들고, 기사에 노션 페이지 ID와 저장 시각을 기록한다.
 * 이미 저장된 기사는 다시 저장하지 않는다.
 */
export async function saveToNotion(articleId: number): Promise<SaveToNotionResult> {
  await requireUser();

  // 서버 액션은 누구나 호출할 수 있는 엔드포인트이므로 인자를 다시 확인한다.
  if (!Number.isSafeInteger(articleId) || articleId <= 0) {
    return { status: "error" };
  }

  try {
    const [article] = await db
      .select({
        titleKo: articles.titleKo,
        summaryKo: articles.summaryKo,
        source: articles.source,
        url: articles.url,
        publishedAt: articles.publishedAt,
        notionPageId: articles.notionPageId,
        categoryName: categories.name,
      })
      .from(articles)
      .leftJoin(categories, eq(articles.categoryId, categories.id))
      .where(eq(articles.id, articleId))
      .limit(1);

    if (!article) {
      return { status: "error" };
    }

    // 이미 저장된 기사(NOTION-5). 다른 탭에서 저장했을 수 있으니 화면만 맞춘다.
    if (article.notionPageId) {
      refresh();
      return { status: "saved" };
    }

    const pageId = await createNotionPage({
      titleKo: article.titleKo,
      summaryKo: article.summaryKo,
      categoryName: article.categoryName,
      sourceLabel: sourceLabels[article.source],
      url: article.url,
      publishedAt: article.publishedAt,
    });

    await db
      .update(articles)
      .set({ notionPageId: pageId, notionSavedAt: new Date() })
      .where(and(eq(articles.id, articleId), isNull(articles.notionPageId)));

    // 카드가 "저장됨"으로 바뀌도록 목록을 다시 그린다.
    refresh();
    return { status: "saved" };
  } catch (error) {
    console.error("노션 저장 실패", error);
    return { status: "error" };
  }
}
