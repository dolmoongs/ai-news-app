import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider, UserButton } from "@clerk/nextjs";
import { koKR } from "@clerk/localizations";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Toaster } from "@/components/ui/sonner";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI 뉴스 수집기",
  description: "해외 AI 뉴스를 한국어 요약으로 모아 보는 개인용 앱",
};

// Clerk 화면(로그인 모달, 사용자 메뉴)도 앱의 색 토큰을 따르게 해서 다크 모드에서 함께 바뀌게 한다.
const clerkAppearance = {
  variables: {
    colorBackground: "var(--popover)",
    colorForeground: "var(--popover-foreground)",
    colorPrimary: "var(--primary)",
    colorPrimaryForeground: "var(--primary-foreground)",
    colorMuted: "var(--muted)",
    colorMutedForeground: "var(--muted-foreground)",
    colorDanger: "var(--destructive)",
    colorInput: "var(--background)",
    colorInputForeground: "var(--foreground)",
    colorNeutral: "var(--foreground)",
    colorBorder: "var(--border)",
    colorRing: "var(--ring)",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider localization={koKR} afterSignOutUrl="/sign-in" appearance={clerkAppearance}>
      {/* 테마 스크립트가 하이드레이션 전에 `dark` 클래스를 붙이므로 html의 불일치 경고는 끈다. */}
      <html
        lang="ko"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
        suppressHydrationWarning
      >
        <head>
          {/* 첫 화면을 칠하기 전에 저장된 테마를 적용해 밝은 화면이 깜빡이지 않게 한다. */}
          <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        </head>
        <body className="min-h-full flex flex-col">
          <header className="border-b">
            <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
              <Link href="/" className="font-semibold">
                AI 뉴스 수집기
              </Link>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                {/* 로그인하지 않은 상태에서는 아무것도 표시하지 않는다. */}
                <UserButton />
              </div>
            </div>
          </header>
          {children}
          <SiteFooter />
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
