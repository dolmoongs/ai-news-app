"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

// 로그인한 뒤 돌아갈 경로를 구한다. proxy가 붙여 준 redirect_url이
// 같은 사이트 주소일 때만 쓰고, 그 밖의 경우에는 메인 화면으로 보낸다.
function getRedirectPath(): string {
  const raw = new URLSearchParams(window.location.search).get("redirect_url");
  if (!raw) return "/";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith("/sign-in")) {
      return "/";
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

export function SignInGate() {
  const { isLoaded, isSignedIn } = useAuth();
  const clerk = useClerk();
  const router = useRouter();
  const autoOpened = useRef(false);

  const openSignInModal = useCallback(() => {
    const redirectPath = getRedirectPath();
    clerk.openSignIn({
      forceRedirectUrl: redirectPath,
      signUpForceRedirectUrl: redirectPath,
    });
  }, [clerk]);

  useEffect(() => {
    if (!isLoaded) return;
    // 이미 로그인한 상태로 이 페이지에 오면 바로 돌려보낸다.
    if (isSignedIn) {
      router.replace(getRedirectPath());
      return;
    }
    // 처음 들어왔을 때 한 번만 모달을 자동으로 연다. 닫으면 버튼으로 다시 연다.
    if (!autoOpened.current) {
      autoOpened.current = true;
      openSignInModal();
    }
  }, [isLoaded, isSignedIn, openSignInModal, router]);

  return (
    <div className="flex max-w-sm flex-col items-center gap-4 text-center">
      <h1 className="text-xl font-semibold">로그인이 필요합니다</h1>
      <p className="text-sm text-muted-foreground">
        로그인하면 해외 AI 뉴스를 한국어 요약으로 볼 수 있습니다.
      </p>
      <Button size="lg" onClick={openSignInModal} disabled={!isLoaded || isSignedIn}>
        로그인
      </Button>
    </div>
  );
}
