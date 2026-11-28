import type { NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

// 로그인 없이 열 수 있는 경로는 로그인 페이지뿐이다. 나머지는 모두 막는다(기본 차단).
function isPublicRoute(req: NextRequest): boolean {
  const { pathname } = req.nextUrl;
  return pathname === "/sign-in" || pathname.startsWith("/sign-in/");
}

export default clerkMiddleware(
  async (auth, req) => {
    if (!isPublicRoute(req)) {
      // 로그인하지 않았으면 페이지 요청은 /sign-in?redirect_url=...로 보내고,
      // 서버 액션 같은 다른 요청은 404로 막는다.
      await auth.protect();
    }
  },
  { signInUrl: "/sign-in" },
);

export const config = {
  matcher: [
    // Next.js 내부 파일과 정적 파일은 건너뛴다(검색 파라미터에 있는 경우는 제외).
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // API 경로에는 항상 실행한다.
    "/(api|trpc)(.*)",
  ],
};
