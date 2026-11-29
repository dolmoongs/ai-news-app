import path from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";

/** 노션 페이지 하나에 담을 기사 정보. */
export type NotionArticle = {
  titleKo: string;
  // 한국어 3줄 요약. 줄바꿈으로 구분한다.
  summaryKo: string;
  // null이면 '미분류'
  categoryName: string | null;
  // 화면에 보여 주는 출처 이름(예: TechCrunch)
  sourceLabel: string;
  url: string;
  publishedAt: Date | null;
};

// 노션 "AI 뉴스" 데이터베이스의 속성 이름. 노션에서 속성 이름이나 종류를 바꾸면 여기도 맞춘다.
// 제목은 title, 카테고리·출처는 텍스트(rich_text), 원문은 URL, 발행일은 날짜 속성이다.
const PROPERTY = {
  title: "제목",
  category: "카테고리",
  source: "출처",
  url: "원문",
  publishedAt: "발행일",
} as const;

// @notionhq/notion-mcp-server 2.6.1의 페이지 생성 도구. 버전마다 이름이 다를 수 있어 listTools()로 확인했다.
const CREATE_PAGE_TOOL = "API-post-page";

// 노션 텍스트 조각 하나에 넣을 수 있는 최대 글자 수.
const RICH_TEXT_LIMIT = 2000;

// stdio 방식에서 하위 프로세스로 실행할 Notion MCP 서버(번들된 CLI 파일 하나).
const NOTION_MCP_CLI = path.join(
  process.cwd(),
  "node_modules",
  "@notionhq",
  "notion-mcp-server",
  "bin",
  "cli.mjs",
);

// 노션 날짜는 카드와 같게 한국 날짜(YYYY-MM-DD)로 넣는다. Vercel 서버는 UTC로 동작한다.
const notionDate = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Seoul",
});

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} 환경변수가 설정되지 않았습니다.`);
  }
  return value;
}

function richText(content: string) {
  return [{ type: "text", text: { content: content.slice(0, RICH_TEXT_LIMIT) } }];
}

/**
 * NOTION_MCP_URL이 있으면 HTTP로, 없으면 Notion MCP 서버를 하위 프로세스로 실행해 stdio로 연결한다.
 */
function createTransport(): Transport {
  const httpUrl = process.env.NOTION_MCP_URL;
  if (httpUrl) {
    const authToken = process.env.NOTION_MCP_AUTH_TOKEN;
    return new StreamableHTTPClientTransport(new URL(httpUrl), {
      requestInit: authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : undefined,
    });
  }

  return new StdioClientTransport({
    command: process.execPath,
    args: [NOTION_MCP_CLI],
    // 하위 프로세스는 PATH 같은 기본 변수만 물려받으므로, 필요한 값만 따로 넘긴다.
    env: {
      NOTION_TOKEN: requireEnv("NOTION_TOKEN"),
      // 회사망·백신처럼 추가 인증서가 필요한 환경에서 앱 서버와 같은 인증서를 쓰게 한다.
      ...(process.env.NODE_EXTRA_CA_CERTS && {
        NODE_EXTRA_CA_CERTS: process.env.NODE_EXTRA_CA_CERTS,
      }),
    },
  });
}

/** 도구 결과의 첫 텍스트를 JSON으로 읽는다. Notion MCP 서버는 노션 API 응답을 JSON 문자열로 돌려준다. */
function readToolJson(result: Awaited<ReturnType<Client["callTool"]>>): Record<string, unknown> | null {
  if (!Array.isArray(result.content)) return null;
  const text = result.content.find(
    (item): item is { type: "text"; text: string } =>
      item.type === "text" && typeof item.text === "string",
  )?.text;
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Notion MCP 서버로 노션 데이터베이스에 기사 페이지를 만들고 페이지 ID를 돌려준다(PRD NOTION-2~4).
 * 서버리스 환경이라 요청마다 연결하고, 끝나면 연결을 닫는다.
 */
export async function createNotionPage(article: NotionArticle): Promise<string> {
  const databaseId = requireEnv("NOTION_DATABASE_ID");

  const summaryLines = article.summaryKo
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const properties: Record<string, unknown> = {
    [PROPERTY.title]: { title: richText(article.titleKo) },
    [PROPERTY.category]: { rich_text: richText(article.categoryName ?? "미분류") },
    [PROPERTY.source]: { rich_text: richText(article.sourceLabel) },
    [PROPERTY.url]: { url: article.url },
    ...(article.publishedAt && {
      [PROPERTY.publishedAt]: { date: { start: notionDate.format(article.publishedAt) } },
    }),
  };

  // 본문: 3줄 요약(글머리표) + 원문 북마크
  const children = [
    ...summaryLines.map((line) => ({
      object: "block",
      type: "bulleted_list_item",
      bulleted_list_item: { rich_text: richText(line) },
    })),
    { object: "block", type: "bookmark", bookmark: { url: article.url } },
  ];

  const client = new Client({ name: "ai-news-collector", version: "1.0.0" });
  try {
    await client.connect(createTransport());
    const result = await client.callTool({
      name: CREATE_PAGE_TOOL,
      arguments: { parent: { database_id: databaseId }, properties, children },
    });

    // 노션 API 오류도 isError 없이 {"status": 400, "code": ..., "message": ...} 텍스트로 온다.
    const page = readToolJson(result);
    if (result.isError || page?.object !== "page" || typeof page.id !== "string") {
      const reason = page ? `${String(page.code ?? page.status)}: ${String(page.message ?? "")}` : "응답 없음";
      throw new Error(`노션 페이지를 만들지 못했습니다 (${reason})`);
    }
    return page.id;
  } finally {
    // stdio 방식이면 하위 프로세스도 함께 종료된다.
    await client.close();
  }
}
