"use client";

import { useSyncExternalStore } from "react";
import { getTheme, subscribeTheme, type Theme } from "@/lib/theme";

// 현재 테마를 읽는다. 서버에서는 알 수 없으므로 null이고, 하이드레이션 뒤에 실제 값으로 바뀐다.
export function useTheme(): Theme | null {
  return useSyncExternalStore(subscribeTheme, getTheme, () => null);
}
