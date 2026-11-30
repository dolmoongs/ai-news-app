import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { dashboardHref, type DashboardQuery } from "@/lib/dashboard-url";
import { cn } from "@/lib/utils";

type Props = {
  /** 페이지를 옮겨도 카테고리 필터와 검색어는 유지한다. */
  query: DashboardQuery;
  page: number;
  pageCount: number;
};

// 현재 페이지 앞뒤로 보여 줄 번호 개수.
const SIBLING_COUNT = 2;

/**
 * 카드 그리드 아래의 페이지 이동. 페이지가 하나뿐이어도 그린다(이때 [1]만 보이고 나머지 버튼은 비활성).
 * 예: 100페이지 중 50페이지 → [처음][이전] 1 … 48 49 [50] 51 52 … 100 [다음][끝]
 */
export function Pagination({ query, page, pageCount }: Props) {
  const isFirst = page <= 1;
  const isLast = page >= pageCount;

  return (
    <nav aria-label="페이지" className="flex justify-center">
      <ul className="flex flex-wrap items-center justify-center gap-1">
        <li>
          <PageStep
            label="처음"
            target={isFirst ? null : dashboardHref(query, 1)}
            icon={<ChevronsLeft aria-hidden />}
            iconFirst
          />
        </li>
        <li>
          <PageStep
            label="이전"
            target={isFirst ? null : dashboardHref(query, page - 1)}
            icon={<ChevronLeft aria-hidden />}
            iconFirst
          />
        </li>
        {pageItems(page, pageCount).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} aria-hidden className="px-1 text-sm text-muted-foreground">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={dashboardHref(query, item)}
                aria-current={item === page ? "page" : undefined}
                aria-label={`${item}페이지`}
                className={cn(
                  buttonVariants({ variant: item === page ? "outline" : "ghost" }),
                  "min-w-8 tabular-nums",
                  item !== page && "text-muted-foreground",
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
        <li>
          <PageStep
            label="다음"
            target={isLast ? null : dashboardHref(query, page + 1)}
            icon={<ChevronRight aria-hidden />}
          />
        </li>
        <li>
          <PageStep
            label="끝"
            target={isLast ? null : dashboardHref(query, pageCount)}
            icon={<ChevronsRight aria-hidden />}
          />
        </li>
      </ul>
    </nav>
  );
}

function PageStep({
  label,
  target,
  icon,
  iconFirst = false,
}: {
  label: string;
  target: string | null;
  icon: React.ReactNode;
  iconFirst?: boolean;
}) {
  const className = buttonVariants({ variant: "ghost" });
  const content = iconFirst ? (
    <>
      {icon}
      {label}
    </>
  ) : (
    <>
      {label}
      {icon}
    </>
  );

  // 갈 곳이 없으면(1페이지의 [처음]·[이전], 마지막 페이지의 [다음]·[끝]) 링크 없이 흐리게 둔다.
  if (!target) {
    return (
      <span aria-disabled="true" className={cn(className, "pointer-events-none opacity-50")}>
        {content}
      </span>
    );
  }
  return (
    <Link href={target} className={className}>
      {content}
    </Link>
  );
}

/**
 * 보여 줄 페이지 번호.
 * 첫 페이지와 마지막 페이지는 항상 보여 주고, 현재 페이지 앞뒤로 SIBLING_COUNT개씩 보여 준다.
 * 첫·마지막 페이지와 가운데 번호가 이어지지 않으면 그 사이에 "…"를 넣는다.
 */
function pageItems(page: number, pageCount: number): (number | "gap")[] {
  const start = Math.max(2, page - SIBLING_COUNT);
  const end = Math.min(pageCount - 1, page + SIBLING_COUNT);

  const items: (number | "gap")[] = [1];
  if (start > 2) items.push("gap");
  for (let i = start; i <= end; i++) items.push(i);
  if (end < pageCount - 1) items.push("gap");
  if (pageCount > 1) items.push(pageCount);
  return items;
}
