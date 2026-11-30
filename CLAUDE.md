# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 프로젝트 개요

TechCrunch AI, The Verge AI의 RSS를 버튼을 누를 때 가져와서 Claude가 한국어 제목·3줄 요약·카테고리를 만들고, 카드로 보여 주며 노션에 저장하는 **혼자 쓰는 개인용** Next.js 앱입니다. 요구사항, 데이터 모델, 화면, 마일스톤은 모두 `PRD.md`에 있으며 이 문서가 기준입니다. 구현은 PRD 11장의 마일스톤(M1~M8) 순서대로 진행합니다.

화면을 만들거나 고칠 때는 먼저 **`ui.md`**를 읽고 따릅니다. 이 문서에는 색 토큰, 글자 크기, 간격, 컴포넌트 상태(로딩·성공·실패), 화면 문구, 반응형, 접근성 규칙이 있습니다. 무엇을 만들지는 PRD가 정하고, 어떻게 보이게 할지는 `ui.md`가 정합니다.

## 명령어

```bash
npm run dev      # 개발 서버 (localhost:3000)
npm run build    # 프로덕션 빌드. 타입 검사도 여기서 함
npm run lint     # ESLint (flat config, eslint-config-next)
npx shadcn@latest add <component>   # shadcn/ui 컴포넌트 추가
npx drizzle-kit push                # 스키마를 Neon DB에 반영 (M3에서 drizzle.config.ts 작성 후)
npx drizzle-kit studio              # DB 내용 확인
```

테스트 프레임워크는 없습니다. 완료 여부는 `npm run build`와 `npm run lint` 통과, 그리고 PRD 13장 인수 기준으로 확인합니다.

## 기능 개발 흐름 (`/news-workflow`)

새 기능은 `/news-workflow <브랜치-이름>`으로 시작합니다. 정의는 `.claude/commands/news-workflow.md`에 있습니다.

1. main 브랜치인지 확인합니다. 아니면 경고하고 main으로 이동할지 묻습니다.
2. 기능 브랜치를 만듭니다. 이름을 주지 않으면 어떤 기능인지 묻고 영어 소문자-하이픈 이름을 제안합니다.
3. "이제 개발을 시작하세요!"와 함께 이 문서 기준으로 기술 스택과 컨벤션을 정리해 보여 줍니다.
4. '완료' 또는 'done'을 입력하면 변경 파일을 보여 주고, lint와 build를 돌린 뒤 커밋 메시지를 제안합니다. 확인하면 커밋하고 main에 병합합니다.
5. 작업 내용을 요약합니다. push와 브랜치 삭제는 하지 않습니다.

커밋 메시지는 한국어로 쓰고, 첫 줄은 `기능 이름: 무엇을 했는지`, 그 아래에 `- `로 바뀐 점을 적습니다.

## 이 스택에서 주의할 점

- **Next.js 16**: 라우트 보호 파일은 `middleware.ts`가 아니라 **`proxy.ts`**입니다. API가 학습 데이터와 다를 수 있으니 `node_modules/next/dist/docs/`를 먼저 확인합니다.
- **`next.config.ts`에 `cacheComponents: true`가 켜져 있습니다.** 그래서 예전 route segment config(`dynamic`, `revalidate`, `fetchCache`) 대신 Cache Components 방식을 씁니다. Clerk `auth()`, DB 조회, `searchParams`처럼 요청마다 달라지는 값을 다룰 때는 `node_modules/next/dist/docs/`의 "Migrating to Cache Components" 문서와 Clerk 호환성을 먼저 확인합니다.
- **Tailwind v4는 PostCSS가 아니라 `next.config.ts`의 turbopack 로더(`@tailwindcss/turbopack`)로 연결되어 있습니다.** `postcss.config`나 `tailwind.config`는 만들지 않습니다.
- **shadcn/ui 스타일은 `base-nova`입니다.** 컴포넌트가 Radix가 아니라 Base UI(`@base-ui/react`) 기반이라 예전 예제와 props가 다를 수 있습니다. `cn`은 clsx + tailwind-merge 대신 `cn` 패키지에서 가져옵니다(`lib/utils.ts`).
- **Clerk는 `@clerk/nextjs` 7입니다.** 
  - `SignedIn`, `SignedOut`, `Protect`는 제거되었습니다. 서버에서는 `<Show>`를 쓰는데, 내부에서 `auth()`를 호출하므로 Cache Components에서는 `<Suspense>` 안에 두어야 합니다. 클라이언트에서는 `useAuth()`를 씁니다.
  - `createRouteMatcher`는 지원 중단(deprecated)되었습니다.
  - `ClerkProvider`의 `dynamic`은 기본값(false)으로 둡니다. true로 바꾸면 요청 헤더를 읽어서 정적 셸과 충돌합니다.
- **개발 서버가 켜진 상태에서 `npm install`을 하면, 설치 후 반드시 서버를 다시 시작합니다.** 재시작하지 않으면 Clerk 모듈이 두 번 로드되어 "useAuth can only be used within the `<ClerkProvider />`" 오류가 납니다.
- **zod는 v4입니다.**
- **`@notionhq/notion-mcp-server`는 `2.6.1`로 버전을 고정했습니다.** `^`로 올리지 않습니다. 도구 이름과 인자는 버전마다 다르므로 `listTools()`로 확인한 뒤 맞춥니다.
- `.gitignore`가 `.env*`를 모두 제외합니다. `.env.example`을 커밋하려면 `!.env.example` 예외를 추가해야 합니다. 환경변수 목록은 PRD 10장에 있습니다.

## 아키텍처 (PRD 7~8장 기준)

- **인증 (구현됨)**: Clerk는 접근을 막는 용도일 뿐이고, 데이터를 사용자별로 나누지 않습니다.
  - `proxy.ts`는 `/sign-in`을 뺀 모든 경로에서 `auth.protect()`를 호출합니다. 로그인하지 않은 페이지 요청은 `/sign-in?redirect_url=...`로 보내고, 서버 액션 같은 다른 요청은 404로 막습니다.
  - 로그인은 **모달**로 합니다. `/sign-in` 페이지에 Clerk `<SignIn>`을 두지 않고, `components/SignInGate.tsx`가 `openSignIn()`으로 모달을 자동으로 엽니다. 로그인하면 `redirect_url`로 돌아가는데, 같은 사이트 주소일 때만 그렇게 합니다.
  - 루트 레이아웃에 `ClerkProvider`(한국어 `koKR`, `afterSignOutUrl="/sign-in"`)와 헤더의 `UserButton`이 있습니다.
  - **모든 서버 액션과 데이터 조회는 `requireUser()`(`lib/auth.ts`)로 로그인 여부와 `ALLOWED_USER_ID`를 다시 확인합니다.** 경로 매칭에만 의존하지 말라는 Clerk 권고도 있습니다. `ALLOWED_USER_ID`가 비어 있으면 모든 사용자를 거부합니다.
  - 데이터 변경은 API 라우트가 아니라 서버 액션으로만 합니다.

아래 항목은 구현 예정입니다.
- **뉴스 가져오기 `fetchNews()`**: 두 피드를 병렬로 가져와 피드마다 최신 10건을 읽습니다 → DB에 있는 URL은 제외합니다 → 새 기사를 5건씩 묶어 Claude에 병렬로 요청합니다 → 성공한 기사만 저장합니다. 실패한 기사는 저장하지 않으므로 다음 가져오기 때 자연스럽게 다시 시도됩니다. 피드 하나가 실패해도 나머지 피드는 계속 처리합니다.
- **Claude 호출 (`lib/claude.ts`)**: `messages.parse()`와 `zodOutputFormat()`으로 구조화 출력(`index`, `titleKo`, `summaryKo[3]`, `categoryId | null`)을 받습니다. 모델은 `ANTHROPIC_MODEL`(기본 `claude-opus-5-5`), effort는 `low`입니다. `stop_reason`이 `refusal`이면 그 묶음을 실패로 처리하고, `max_tokens`이면 묶음을 반으로 나눠 다시 보냅니다. 돌려받은 `categoryId`는 서버에서 실제로 있는 ID인지 확인하고, 없으면 `null`로 바꿉니다.
- **카테고리**: `articles.categoryId`가 `null`이면 '미분류'입니다. FK는 `on delete set null`이라서, 카테고리를 지우면 그 기사는 자동으로 미분류가 됩니다. 목록 필터는 URL 쿼리 `?category=`로 유지합니다.
- **노션 저장 `saveToNotion()` (`lib/notion-mcp.ts`)**: Claude를 거치지 않습니다. 앱 서버가 MCP 클라이언트로 Notion MCP 서버에 **요청마다 연결하고, 저장이 끝나면 연결을 닫습니다.** 기본 연결은 stdio로, `process.execPath`로 notion-mcp-server를 하위 프로세스로 실행합니다. `NOTION_MCP_URL`이 있으면 HTTP로 연결합니다. 저장에 성공하면 `notionPageId`와 `notionSavedAt`을 기록하고, 이미 저장된 기사는 다시 저장하지 않습니다.
- **Vercel 배포**: notion-mcp-server 파일이 함수 번들에 포함되도록 `next.config.ts`에 `serverExternalPackages`와 `outputFileTracingIncludes`를 설정합니다. 뉴스 가져오기는 오래 걸리므로 `maxDuration`을 넉넉하게 잡습니다. Vercel에서 stdio 방식이 실패하면 코드는 그대로 두고 환경변수(`NOTION_MCP_URL`)만 바꿔 HTTP 방식으로 전환합니다.
