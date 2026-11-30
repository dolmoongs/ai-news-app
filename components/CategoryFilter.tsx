import Link from "next/link";

import { AddCategoryDialog } from "@/components/AddCategoryDialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  dashboardHref,
  type CategoryFilter as Filter,
  type DashboardQuery,
} from "@/lib/dashboard-url";
import { cn } from "@/lib/utils";

const chip =
  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const chipIdle =
  "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground";
const chipActive = "border-primary bg-primary text-primary-foreground";
const chipAdd =
  "border-dashed border-border bg-transparent text-muted-foreground hover:border-foreground/30 hover:bg-muted hover:text-foreground";

type Props = {
  categories: { id: number; name: string; articleCount: number }[];
  total: number;
  uncategorized: number;
  /** 지금 보고 있는 조건. 칩을 누르면 검색어는 그대로 두고 카테고리만 바꿔 1페이지로 간다. */
  query: DashboardQuery;
};

/**
 * 카드 목록 위의 카테고리 칩 줄. 순서는 전체 → 카테고리들 → 미분류 → [+ 카테고리 추가].
 * 검색 중이면 칩의 기사 수도 검색 결과 기준이다.
 */
export function CategoryFilter({ categories, total, uncategorized, query }: Props) {
  const items: { key: string; label: string; count: number; filter: Filter }[] = [
    { key: "all", label: "전체", count: total, filter: "all" },
    ...categories.map((category) => ({
      key: `category-${category.id}`,
      label: category.name,
      count: category.articleCount,
      filter: category.id,
    })),
    { key: "uncategorized", label: "미분류", count: uncategorized, filter: "uncategorized" },
  ];

  return (
    <nav aria-label="카테고리">
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => {
          const isActive = item.filter === query.filter;
          return (
            <li key={item.key}>
              <Link
                href={dashboardHref({ filter: item.filter, keyword: query.keyword })}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(chip, isActive ? chipActive : chipIdle)}
              >
                <span className="max-w-48 truncate" title={item.label}>
                  {item.label}
                </span>
                <span className="text-xs tabular-nums opacity-70">{item.count}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <AddCategoryDialog triggerClassName={cn(chip, chipAdd)} />
        </li>
      </ul>
    </nav>
  );
}

export function CategoryFilterSkeleton() {
  return (
    <div aria-hidden className="flex flex-wrap gap-2">
      {["w-16", "w-24", "w-32", "w-28", "w-28", "w-32", "w-20", "w-32"].map((width, i) => (
        <Skeleton key={i} className={cn("h-8 rounded-full", width)} />
      ))}
    </div>
  );
}
