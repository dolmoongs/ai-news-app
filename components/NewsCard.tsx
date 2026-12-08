import Image from "next/image";
import { ExternalLink } from "lucide-react";

import { DeleteNewsButton } from "@/components/DeleteNewsButton";
import { SaveToNotionButton } from "@/components/SaveToNotionButton";
import { badgeVariants } from "@/components/ui/badge";
import { Card, CardFooter } from "@/components/ui/card";
import { sourceLabels, type ArticleListItem } from "@/lib/articles";
import { cn } from "@/lib/utils";

// Vercel 서버는 UTC로 동작하므로 시간대를 한국으로 고정한다.
const shortDate = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  timeZone: "Asia/Seoul",
});
const fullDate = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

/**
 * 뉴스 카드. 카드 어디를 눌러도 원문이 새 탭에서 열린다(제목 링크의 ::after가 카드 전체를 덮는다).
 * hover 효과는 `h2 a:hover`를 기준으로 해서, 눌렀을 때 원문이 열리는 곳에서만 나타난다.
 * 덮개 위에서 따로 동작해야 하는 요소에는 `relative z-10`을 준다.
 */
export function NewsCard({
  article,
  eagerImage = false,
}: {
  article: ArticleListItem;
  // 화면 첫 줄 카드처럼 바로 보이는 이미지는 지연 로딩하지 않는다(LCP).
  eagerImage?: boolean;
}) {
  const summaryLines = article.summaryKo
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <Card className="relative h-full gap-0 py-0 transition-shadow duration-200 has-[h2_a:focus-visible]:ring-3 has-[h2_a:focus-visible]:ring-ring/50 has-[h2_a:hover]:ring-foreground/30">
      {article.imageUrl && (
        <div className="aspect-video overflow-hidden border-b bg-muted">
          {/*
            RSS 이미지는 호스트가 제각각이라 최적화 없이 원본 주소를 그대로 쓴다.
            제목이 바로 아래에 있으므로 장식용 이미지로 둔다(alt="").
          */}
          <Image
            src={article.imageUrl}
            alt=""
            width={1200}
            height={675}
            unoptimized
            loading={eagerImage ? "eager" : "lazy"}
            className="size-full object-cover duration-300 ease-out group-has-[h2_a:hover]/card:scale-[1.03] motion-safe:transition-[scale]"
          />
        </div>
      )}

      {/*
        카드 오른쪽 위에 고정한다. 썸네일이 있으면 그 위에, 없으면 메타 줄 오른쪽에 놓인다.
        top-4 + size-7의 가운데(30px)가 본문 여백 p-5 + 배지 h-5의 가운데와 같아서 메타 줄과 높이가 맞는다.
      */}
      <DeleteNewsButton articleId={article.id} className="absolute top-4 right-4 z-10" />

      <div className="flex flex-1 flex-col p-5">
        <div
          className={cn(
            "flex min-w-0 items-center gap-2 text-xs text-muted-foreground",
            // 썸네일이 없으면 [X] 버튼이 메타 줄 오른쪽에 놓이므로 그만큼 비운다.
            !article.imageUrl && "pr-8",
          )}
        >
          <span className="font-semibold whitespace-nowrap text-foreground">
            {sourceLabels[article.source]}
          </span>
          {article.publishedAt && (
            <time
              dateTime={article.publishedAt.toISOString()}
              title={fullDate.format(article.publishedAt)}
              className="relative z-10 whitespace-nowrap tabular-nums"
            >
              {shortDate.format(article.publishedAt)}
            </time>
          )}
          {article.categoryName ? (
            // Badge 컴포넌트는 Base UI 훅을 쓰므로, 서버 컴포넌트에서는 스타일만 가져다 쓴다.
            <span
              className={cn(
                badgeVariants({ variant: "secondary" }),
                "relative z-10 max-w-40 min-w-0 shrink",
              )}
            >
              <span className="truncate" title={article.categoryName}>
                {article.categoryName}
              </span>
            </span>
          ) : (
            <span className={cn(badgeVariants({ variant: "outline" }), "text-muted-foreground")}>
              미분류
            </span>
          )}
        </div>

        <h2 className="mt-3 line-clamp-3 text-lg leading-[1.45] font-semibold tracking-[-0.01em] text-pretty break-keep">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="decoration-foreground/40 decoration-1 underline-offset-4 outline-none after:absolute after:inset-0 hover:underline"
          >
            {article.titleKo}
            <span className="sr-only">(새 탭에서 열림)</span>
          </a>
        </h2>

        {/* 요약에는 position을 주지 않는다. 주면 제목 링크의 덮개 위로 올라와 클릭이 막힌다. */}
        <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-[1.7] break-keep text-foreground/75 marker:text-foreground/30">
          {summaryLines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>

      <CardFooter className="mt-auto justify-between bg-transparent px-5 py-3">
        {/*
          링크는 제목 하나뿐이다. 여기는 어디로 가는지 알려 주는 표시이고, 누르면 덮개(제목 링크)가 받는다.
          화살표가 움직이면 덮개 위로 올라오므로 pointer-events-none으로 클릭과 hover를 통과시킨다.
        */}
        <span
          aria-hidden
          className="pointer-events-none inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors group-has-[h2_a:hover]/card:text-foreground"
        >
          원문 보기
          <ExternalLink className="size-3.5 duration-200 group-has-[h2_a:hover]/card:translate-x-0.5 group-has-[h2_a:hover]/card:-translate-y-0.5 motion-safe:transition-[translate]" />
        </span>
        <div className="relative z-10">
          <SaveToNotionButton articleId={article.id} saved={article.notionPageId !== null} />
        </div>
      </CardFooter>
    </Card>
  );
}
