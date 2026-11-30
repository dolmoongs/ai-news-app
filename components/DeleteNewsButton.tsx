"use client";

import { useTransition } from "react";
import { LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { deleteNews } from "@/lib/news-actions";
import { cn } from "@/lib/utils";

const ERROR_MESSAGE = "뉴스를 삭제하지 못했습니다. 다시 시도해 주세요.";

/**
 * 카드 오른쪽 위의 [X] 버튼(PRD LIST-9). 누르면 기사를 DB에서 지우고, 목록을 다시 그려 카드가 사라진다.
 * 썸네일 위에 놓일 수 있으므로 반투명 배경을 깔아 이미지 위에서도 보이게 한다.
 */
export function DeleteNewsButton({
  articleId,
  className,
}: {
  articleId: number;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        const result = await deleteNews(articleId);
        if (result.status === "deleted") {
          toast.success("뉴스를 삭제했습니다.");
        } else {
          toast.error(ERROR_MESSAGE);
        }
      } catch {
        toast.error(ERROR_MESSAGE);
      }
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={handleClick}
      disabled={pending}
      aria-busy={pending || undefined}
      // 아이콘만 있는 버튼이므로 화면 낭독기와 마우스 사용자에게 이름을 알려 준다.
      aria-label={pending ? "삭제 중…" : "뉴스 삭제"}
      title="뉴스 삭제"
      className={cn(
        "bg-background/80 text-muted-foreground hover:bg-background hover:text-foreground",
        className,
      )}
    >
      {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <X aria-hidden />}
    </Button>
  );
}
