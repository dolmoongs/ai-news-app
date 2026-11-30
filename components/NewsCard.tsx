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
    <Card className="relative h-full gap-0 py-0">
      {article.imageUrl && (
        // RSS 이미지는 호스트가 제각각이라 최적화 없이 원본 주소를 그대로 쓴다.
        // 제목이 바로 아래에 있으므로 장식용 이미지로 둔다(alt="").
        <Image
          src={article.imageUrl}
          alt=""
          width={1200}
          height={675}
          unoptimized
          loading={eagerImage ? "eager" : "lazy"}
          className="aspect-video h-auto w-full object-cover"
        />
      )}

      {/*
        카드 오른쪽 위에 고정한다. 썸네일이 있으면 그 위에, 없으면 메타 줄 오른쪽에 놓인다.
        top-4 + size-7의 가운데(30px)가 본문 여백 p-5 + 배지 h-5의 가운데와 같아서 메타 줄과 높이가 맞는다.
      */}
      <DeleteNewsButton articleId={article.id} className="absolute top-4 right-4 z-10" />

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div
          className={cn(
            "flex min-w-0 items-center gap-2 text-xs text-muted-foreground",
            // 썸네일이 없으면 [X] 버튼이 메타 줄 오른쪽에 놓이므로 그만큼 비운다.
            !article.imageUrl && "pr-8",
          )}
        >
          {article.categoryName ? (
            // Badge 컴포넌트는 Base UI 훅을 쓰므로, 서버 컴포넌트에서는 스타일만 가져다 쓴다.
            <span className={cn(badgeVariants({ variant: "secondary" }), "max-w-40")}>
              <span className="truncate" title={article.categoryName}>
                {article.categoryName}
              </span>
            </span>
          ) : (
            <span className={cn(badgeVariants({ variant: "outline" }), "text-muted-foreground")}>
              미분류
            </span>
          )}
          <span className="font-medium whitespace-nowrap text-foreground">
            {sourceLabels[article.source]}
          </span>
          {article.publishedAt && (
            <>
              <span aria-hidden>·</span>
              <time
                dateTime={article.publishedAt.toISOString()}
                title={fullDate.format(article.publishedAt)}
                className="whitespace-nowrap"
              >
                {shortDate.format(article.publishedAt)}
              </time>
            </>
          )}
        </div>

        <h2 className="line-clamp-3 text-base leading-snug font-semibold text-pretty break-keep">
          {article.titleKo}
        </h2>

        <ul className="list-disc space-y-1 pl-4 text-sm leading-relaxed break-keep marker:text-muted-foreground">
          {summaryLines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>

      <CardFooter className="mt-auto justify-between px-5 py-3">
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          원문 보기
          <ExternalLink className="size-3.5" aria-hidden />
          <span className="sr-only">(새 탭에서 열림)</span>
        </a>
        <SaveToNotionButton articleId={article.id} saved={article.notionPageId !== null} />
      </CardFooter>
    </Card>
  );
}
