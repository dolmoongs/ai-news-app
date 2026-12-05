"use client";

import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { useFetchNews } from "@/components/FetchNewsProvider";
import { Button } from "@/components/ui/button";
import { fetchNews } from "@/lib/news-actions";

const ERROR_MESSAGE = "뉴스를 가져오지 못했습니다. 다시 시도해 주세요.";

/** 대시보드 제목 오른쪽의 [뉴스 가져오기] 버튼(PRD FETCH-1, FETCH-6, FETCH-7). */
export function FetchNewsButton() {
  const { pending, startTransition } = useFetchNews();

  function handleClick() {
    startTransition(async () => {
      try {
        const result = await fetchNews();
        if (result.status === "error") {
          toast.error(ERROR_MESSAGE);
          return;
        }

        const { added, updated, failed, failedFeeds } = result;
        const title =
          failed > 0
            ? `새 기사 ${added}건 추가 (실패 ${failed}건)`
            : added > 0
              ? `새 기사 ${added}건 추가`
              : "새 기사가 없습니다";
        const description =
          [
            ...(updated > 0 ? [`기존 기사 ${updated}건을 번역했습니다.`] : []),
            ...failedFeeds.map((label) => `${label} 피드를 가져오지 못했습니다.`),
          ].join(" ") || undefined;

        if (failed > 0 || failedFeeds.length > 0) {
          toast.warning(title, { description });
        } else {
          toast.success(title, { description });
        }
      } catch {
        toast.error(ERROR_MESSAGE);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5 sm:items-end">
      <Button
        size="lg"
        onClick={handleClick}
        disabled={pending}
        aria-busy={pending || undefined}
        className="w-full sm:w-auto"
      >
        <RefreshCw className={pending ? "animate-spin" : undefined} aria-hidden />
        {pending ? "가져오는 중…" : "뉴스 가져오기"}
      </Button>
      {/* 안내 문구가 나타나도 화면 읽기 프로그램이 알 수 있게 한다. */}
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {pending ? "번역과 요약에 1분쯤 걸릴 수 있습니다." : null}
      </p>
    </div>
  );
}
