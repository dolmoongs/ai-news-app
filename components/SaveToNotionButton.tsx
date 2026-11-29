"use client";

import { useState, useTransition } from "react";
import { BookmarkPlus, Check, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { saveToNotion } from "@/lib/notion-actions";

const errorMessage = "노션에 저장하지 못했습니다. 다시 시도해 주세요.";

/** 카드 아래의 [뉴스 저장] 버튼(PRD NOTION-1, NOTION-5, NOTION-6). 저장이 끝나면 "저장됨"으로 바뀐다. */
export function SaveToNotionButton({ articleId, saved }: { articleId: number; saved: boolean }) {
  // 서버가 목록을 다시 그리기 전에도 바로 "저장됨"을 보여 준다.
  const [savedNow, setSavedNow] = useState(false);
  const [pending, startTransition] = useTransition();

  if (saved || savedNow) {
    // 다시 누를 수 없으므로 버튼이 아니라 글자로 보여 준다. 높이는 버튼과 같게 해서 카드가 흔들리지 않게 한다.
    return (
      <span className="inline-flex h-7 items-center gap-1 text-sm text-muted-foreground">
        <Check className="size-3.5" aria-hidden />
        저장됨
      </span>
    );
  }

  function handleClick() {
    startTransition(async () => {
      try {
        const result = await saveToNotion(articleId);
        if (result.status === "saved") {
          setSavedNow(true);
          toast.success("노션에 저장했습니다.");
        } else {
          toast.error(errorMessage);
        }
      } catch {
        toast.error(errorMessage);
      }
    });
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={pending}
      aria-busy={pending || undefined}
    >
      {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : <BookmarkPlus aria-hidden />}
      {pending ? "저장 중…" : "뉴스 저장"}
    </Button>
  );
}
