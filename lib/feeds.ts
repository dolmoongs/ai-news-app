import Parser from "rss-parser";

import type { ArticleSource } from "@/lib/db/schema";

export type Feed = {
  source: ArticleSource;
  label: string;
  url: string;
};

/** 뉴스 소스(PRD 3장). TechCrunch는 RSS 2.0, The Verge는 Atom이다. */
export const FEEDS: Feed[] = [
  {
    source: "techcrunch",
    label: "TechCrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    source: "theverge",
    label: "The Verge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
];

/** 피드 항목을 DB에 넣기 좋게 정리한 형태. */
export type FeedArticle = {
  source: ArticleSource;
  url: string;
  originalTitle: string;
  author: string | null;
  imageUrl: string | null;
  publishedAt: Date;
  summary: string;
  /** Claude 번역·요약 입력용 본문. DB에는 저장하지 않는다. */
  content: string;
};

// 지난 24시간 안에 발행된 기사 중 피드마다 최신 10건까지만 가져온다.
const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_ITEMS_PER_FEED = 10;
const SUMMARY_MAX_LENGTH = 300;
const CONTENT_MAX_LENGTH = 3000;
const FETCH_TIMEOUT_MS = 10_000;

type MediaContent = { $?: { url?: string; medium?: string; type?: string } };
type CustomItem = {
  mediaContent?: MediaContent[];
  "content:encoded"?: string;
  author?: string;
};

const parser: Parser<Record<string, unknown>, CustomItem> = new Parser({
  customFields: {
    item: [["media:content", "mediaContent", { keepArray: true }], "content:encoded"],
  },
});

/**
 * 피드 하나를 읽어서 최근 기사를 돌려준다. 요청이나 파싱이 실패하면 예외를 던진다.
 * parseURL() 대신 fetch를 쓰는 이유: 타임아웃을 걸고, 요청 헤더에 개인 정보가 들어가지 않게 하려고.
 */
export async function fetchFeed(feed: Feed): Promise<FeedArticle[]> {
  const response = await fetch(feed.url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      "User-Agent": "ai-news-collector/1.0",
      Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
    },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`${feed.label} 피드 응답 오류: ${response.status}`);
  }

  const parsed = await parser.parseString(await response.text());
  const since = Date.now() - RECENT_WINDOW_MS;

  return parsed.items
    .map((item) => toFeedArticle(feed.source, item))
    .filter((article): article is FeedArticle => article !== null)
    .filter((article) => article.publishedAt.getTime() >= since)
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .slice(0, MAX_ITEMS_PER_FEED);
}

function toFeedArticle(
  source: ArticleSource,
  item: Parser.Item & CustomItem,
): FeedArticle | null {
  const url = item.link?.trim();
  const originalTitle = cleanText(item.title ?? "");
  // 발행일이 없으면 24시간 안인지 판단할 수 없으므로 버린다.
  const publishedAt = item.isoDate ? new Date(item.isoDate) : null;
  if (!url || !originalTitle || !publishedAt || Number.isNaN(publishedAt.getTime())) {
    return null;
  }

  const html = item["content:encoded"] ?? item.content ?? "";
  const summary = truncate(
    cleanText(item.summary ?? item.contentSnippet ?? stripTags(html)),
    SUMMARY_MAX_LENGTH,
  );
  // 본문이 없으면 RSS 요약이라도 Claude에 넘긴다.
  const content = truncate(cleanText(html) || summary, CONTENT_MAX_LENGTH);

  return {
    source,
    url,
    originalTitle,
    author: cleanText(item.creator ?? item.author ?? "") || null,
    imageUrl: findImageUrl(item, html),
    publishedAt,
    // summaryKo는 not null이라 RSS에 요약이 없으면 원제를 대신 넣는다.
    summary: summary || originalTitle,
    content: content || originalTitle,
  };
}

/** 썸네일 찾기(FETCH-8): enclosure → media:content → 본문 첫 이미지 순서. */
function findImageUrl(item: Parser.Item & CustomItem, html: string): string | null {
  const enclosure = item.enclosure;
  if (enclosure?.url && (!enclosure.type || enclosure.type.startsWith("image/"))) {
    return toHttpUrl(enclosure.url);
  }

  for (const media of item.mediaContent ?? []) {
    const attrs = media.$;
    if (!attrs?.url) continue;
    const isImage =
      attrs.medium === "image" || attrs.type?.startsWith("image/") || (!attrs.medium && !attrs.type);
    if (isImage) return toHttpUrl(attrs.url);
  }

  const match = html.match(/<img\b[^>]*?\ssrc=["']([^"']+)["']/i);
  return match ? toHttpUrl(decodeEntities(match[1])) : null;
}

// 이미지 주소는 http(s)만 받는다.
function toHttpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ");
}

function cleanText(text: string): string {
  return decodeEntities(stripTags(text)).replace(/\s+/g, " ").trim();
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

// 단어 중간에서 자르지 않도록 마지막 공백에서 끊는다.
function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
