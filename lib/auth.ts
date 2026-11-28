import { auth } from "@clerk/nextjs/server";

/**
 * 서버 액션 첫 줄에서 호출한다(PRD AUTH-4).
 * proxy.ts가 이미 막고 있지만, 로그인 여부와 허용된 사용자인지를 한 번 더 확인한다.
 * ALLOWED_USER_ID가 비어 있으면 아무도 통과시키지 않는다.
 */
export async function requireUser(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("로그인이 필요합니다.");
  }

  const allowedUserId = process.env.ALLOWED_USER_ID;
  if (!allowedUserId) {
    throw new Error("ALLOWED_USER_ID 환경변수가 설정되지 않았습니다.");
  }
  if (userId !== allowedUserId) {
    throw new Error("이 앱을 사용할 권한이 없습니다.");
  }

  return userId;
}
