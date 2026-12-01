import { badgeVariants } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { countAllArticles } from "@/lib/articles";
import { cn } from "@/lib/utils";

/**
 * 페이지 제목 옆에서 지금까지 수집한 뉴스의 총 개수를 보여 주는 배지(PRD LIST-10).
 * 로그인 확인과 DB 조회를 하므로 반드시 <Suspense> 안에 둔다.
 * 뉴스를 가져오거나 지우면 서버 액션의 refresh()로 다시 그려져서 숫자도 바뀐다.
 */
export async function NewsCountBadge() {
  const total = await countAllArticles();
  // 세지 못했으면 배지만 빼고 나머지 화면은 그대로 둔다.
  if (total === null) return null;

  // Badge 컴포넌트는 Base UI 훅을 쓰므로 서버 컴포넌트에서는 스타일만 가져다 쓴다(ui.md 2.5).
  // 배지가 inline-flex + gap이라 글자를 여러 조각으로 나누면 사이가 벌어지므로 문자열 하나로 넣는다.
  return (
    <span className={cn(badgeVariants({ variant: "secondary" }), "tabular-nums")}>
      {`총 ${total.toLocaleString("ko-KR")}개의 뉴스`}
    </span>
  );
}

export function NewsCountBadgeSkeleton() {
  return <Skeleton aria-hidden className="h-5 w-24 rounded-4xl" />;
}
