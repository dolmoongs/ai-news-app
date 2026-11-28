import type { Metadata } from "next";
import { SignInGate } from "@/components/SignInGate";

export const metadata: Metadata = {
  title: "로그인 | AI 뉴스 수집기",
};
export default function SignInPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <SignInGate />
    </main>
  );
}
