"use client";

import { useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { fetchNews } from "@/lib/news-actions";

const errorMessage = "뉴스를 가져오지 못했습니다. 다시 시도해 주세요.";

/** 대시보드 제목 오른쪽의 [뉴스 가져오기] 버튼(PRD FETCH-1, FETCH-6, FETCH-7). */
export function FetchNewsButton() {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        const result = await fetchNews();
        if (result.status === "error") {
          toast.error(errorMessage);
          return;
        }

        const title = result.added > 0 ? `새 기사 ${result.added}건 추가` : "새 기사가 없습니다";
        if (result.failedFeeds.length > 0) {
          toast.warning(title, {
            description: result.failedFeeds
              .map((label) => `${label} 피드를 가져오지 못했습니다.`)
              .join(" "),
          });
        } else {
          toast.success(title);
        }
      } catch {
        toast.error(errorMessage);
      }
    });
  }

  return (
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
  );
}
