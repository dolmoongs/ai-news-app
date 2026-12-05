"use client";

import type { ReactNode } from "react";

import { useFetchNews } from "@/components/FetchNewsProvider";
import { NewsCardSkeleton } from "@/components/NewsCardSkeleton";

// 화면 폭에 상관없이 자리 표시가 딱 한 줄이 되게 한다(1열, 2열, 3열).
const PLACEHOLDER_VISIBILITY = ["block", "hidden sm:block", "hidden lg:block"];

/**
 * [뉴스 가져오기]가 진행 중일 때 카드 그리드 맨 앞에 넣는 자리 표시 카드. <ul> 안에서 쓴다.
 * 진행 상황은 버튼 아래 안내 문구가 알려 주므로 화면 낭독기에는 읽히지 않게 한다.
 */
export function FetchingNewsItems() {
  const { pending } = useFetchNews();
  if (!pending) return null;

  return PLACEHOLDER_VISIBILITY.map((visibility) => (
    <li key={visibility} aria-hidden className={visibility}>
      <NewsCardSkeleton />
    </li>
  ));
}

/** 가져오는 중에는 children 대신 replacement를 보여 준다. */
export function ReplaceWhileFetching({
  replacement,
  children,
}: {
  replacement: ReactNode;
  children: ReactNode;
}) {
  const { pending } = useFetchNews();
  return pending ? replacement : children;
}
