"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/use-theme";
import { setTheme } from "@/lib/theme";

// 헤더 오른쪽 위의 다크/라이트 모드 전환 버튼. 누를 때마다 두 모드를 오간다.
// 아이콘은 `dark:` 클래스로 고르므로 서버 렌더링 결과와 실제 테마가 달라도 깜빡이지 않는다.
export function ThemeToggle() {
  const theme = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "라이트 모드로 전환" : "다크 모드로 전환";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      <Sun className="hidden dark:block" aria-hidden />
      <Moon className="dark:hidden" aria-hidden />
    </Button>
  );
}
