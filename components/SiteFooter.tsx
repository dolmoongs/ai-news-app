// 모든 페이지 맨 아래에 들어가는 푸터. 요청마다 달라지는 값이 없으므로 정적 셸에 들어간다.
// 연도는 new Date()로 구하지 않는다(Cache Components에서는 미리 렌더링할 때 현재 시각을 읽을 수 없음).
export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto w-full max-w-6xl px-4 py-6">
        <p className="text-center text-sm break-keep text-muted-foreground">
          Copyright 2026 AI 뉴스 수집기. Powered by Claude.
        </p>
      </div>
    </footer>
  );
}
