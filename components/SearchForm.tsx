"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  dashboardHref,
  KEYWORD_MAX_LENGTH,
  parseCategoryFilter,
  parseKeyword,
} from "@/lib/dashboard-url";

/**
 * 카드 목록 위의 키워드 검색창. [검색]을 누르거나 Enter를 치면 `?q=`에 검색어를 담아 이동한다.
 * 고른 카테고리는 유지하고 1페이지부터 보여 준다. 빈 검색어로 검색하면 검색을 지운다.
 *
 * 주소는 서버에서 받지 않고 useSearchParams()로 읽는다. 그래야 검색창이 정적 셸에 들어가서,
 * 검색할 때 목록이 다시 그려지는 동안에도 입력 포커스와 "검색 중…" 상태가 사라지지 않는다.
 */
export function SearchForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const filter = parseCategoryFilter(searchParams.get("category") ?? undefined);
  const keyword = parseKeyword(searchParams.get("q") ?? undefined);

  // 주소의 검색어가 바뀌면(검색 지우기, 뒤로 가기 등) 입력창도 그 값으로 맞춘다.
  const [value, setValue] = useState(keyword);
  const [syncedKeyword, setSyncedKeyword] = useState(keyword);
  if (keyword !== syncedKeyword) {
    setSyncedKeyword(keyword);
    setValue(keyword);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const href = dashboardHref({ filter, keyword: parseKeyword(value) });
    // 칩을 누를 때처럼 화면이 맨 위로 튀지 않게 한다.
    startTransition(() => router.push(href, { scroll: false }));
  }

  return (
    // action과 hidden input은 자바스크립트가 동작하기 전에 제출해도 같은 주소로 가게 하는 대비책이다.
    <form
      role="search"
      action="/dashboard"
      onSubmit={handleSubmit}
      className="flex w-full gap-2 sm:max-w-md"
    >
      {filter !== "all" && <input type="hidden" name="category" value={filter} />}
      <label htmlFor="news-search" className="sr-only">
        뉴스 검색
      </label>
      <Input
        id="news-search"
        type="search"
        name="q"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={KEYWORD_MAX_LENGTH}
        placeholder="키워드로 검색 (예: OpenAI)"
        autoComplete="off"
        enterKeyHint="search"
      />
      <Button type="submit" variant="outline" disabled={pending} aria-busy={pending || undefined}>
        {pending ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden />
            검색 중…
          </>
        ) : (
          <>
            <Search aria-hidden />
            검색
          </>
        )}
      </Button>
    </form>
  );
}

// 검색창이 브라우저에서 그려지기 전까지 같은 크기로 자리를 잡아 둔다.
export function SearchFormSkeleton() {
  return <Skeleton aria-hidden className="h-8 w-full sm:max-w-md" />;
}
