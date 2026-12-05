"use client";

import {
  createContext,
  useContext,
  useTransition,
  type ReactNode,
  type TransitionStartFunction,
} from "react";

type FetchNewsState = {
  pending: boolean;
  startTransition: TransitionStartFunction;
};

const FetchNewsContext = createContext<FetchNewsState | null>(null);

/** [뉴스 가져오기]의 진행 상태를 버튼과 카드 목록이 함께 볼 수 있게 한다. */
export function FetchNewsProvider({ children }: { children: ReactNode }) {
  const [pending, startTransition] = useTransition();

  return <FetchNewsContext value={{ pending, startTransition }}>{children}</FetchNewsContext>;
}

export function useFetchNews() {
  const state = useContext(FetchNewsContext);
  if (!state) {
    throw new Error("useFetchNews는 <FetchNewsProvider> 안에서만 쓸 수 있습니다.");
  }
  return state;
}
