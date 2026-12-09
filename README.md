# AI 뉴스 수집기

TechCrunch와 The Verge의 AI 뉴스를 버튼 한 번으로 가져와, Claude가 한국어 제목·3줄 요약·카테고리를 만들어 카드로 보여 주는 **개인용** 웹앱입니다. 마음에 드는 기사는 노션 데이터베이스에 저장합니다.

- 요구사항, 데이터 모델, 화면 구성, 마일스톤: [`PRD.md`](./PRD.md)
- 색, 글자, 간격, 문구 등 화면 규칙: [`ui.md`](./ui.md)

## 주요 기능

- **뉴스 가져오기**: 두 RSS 피드를 동시에 읽어, 최근 24시간 안에 발행된 기사를 피드마다 최대 10건 가져옵니다. 이미 저장된 URL은 건너뜁니다.
- **한국어 번역·요약·분류**: 새 기사를 5건씩 묶어 Claude에 병렬로 보내고, 한국어 제목과 3줄 요약을 만들고 카테고리 하나로 분류합니다. 처리에 실패한 기사는 저장하지 않으므로 다음 가져오기 때 다시 시도됩니다.
- **카드 목록**: 출처, 발행일, 카테고리, 한국어 제목, 3줄 요약, 원문 링크를 카드로 보여 줍니다. 한 페이지에 9개씩 나눠 보여 줍니다.
- **카테고리 필터**: 전체 / 카테고리별 / 미분류 칩으로 거르고, 고른 필터는 `?category=` 쿼리로 유지됩니다. 칩에서 바로 카테고리를 추가할 수 있습니다.
- **키워드 검색**: 검색창에 키워드를 넣고 [검색]이나 Enter를 누르면 한국어 제목·요약·원제에서 찾습니다. 검색어는 `?q=` 쿼리로 유지되고 카테고리 필터와 함께 쓸 수 있습니다.
- **노션 저장**: 카드의 [뉴스 저장] 버튼을 누르면 앱 서버가 Notion MCP 서버를 호출해 노션 데이터베이스에 페이지를 만듭니다. 저장한 기사는 다시 저장되지 않습니다.
- **접근 제한**: Clerk로 로그인해야 쓸 수 있고, `ALLOWED_USER_ID`에 지정한 사용자만 데이터를 보고 바꿀 수 있습니다.

## 기술 스택

| 역할 | 기술 |
|---|---|
| 프레임워크 | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| UI | Tailwind CSS v4, shadcn/ui (`base-nova`, Base UI 기반), sonner |
| 로그인 | Clerk (`@clerk/nextjs` 7) |
| 데이터베이스 | Neon (서버리스 Postgres), Drizzle ORM |
| RSS 파싱 | `rss-parser` |
| 번역·요약·분류 | Claude API (`@anthropic-ai/sdk`), zod 4 구조화 출력 |
| 노션 저장 | `@notionhq/notion-mcp-server` 2.6.1 + `@modelcontextprotocol/sdk` |

## 사용한 플러그인

- Frontend Design: UI 디자인 품질 향상
- commit-commands: 깃 워크플로 자동화

## 시작하기

### 1. 준비물

- Node.js 20.9 이상
- 아래 서비스의 계정과 키

| 서비스 | 준비할 것 |
|---|---|
| [Clerk](https://clerk.com) | 앱을 만들고 키를 발급받습니다. 가입 제한(Allowlist)에 본인 이메일만 등록합니다. |
| [Neon](https://neon.tech) | 프로젝트를 만들고 연결 문자열을 발급받습니다. |
| [Anthropic](https://console.anthropic.com) | API 키를 발급받습니다. |
| [Notion](https://www.notion.so/profile/integrations) | 아래 "노션 데이터베이스 준비"를 따릅니다. |

### 2. 설치

```bash
git clone https://github.com/dolmoongs/ai-news-app.git
cd ai-news-app
npm install
```

### 3. 환경변수

프로젝트 루트에 `.env.local`을 만들고 값을 채웁니다. `.env*` 파일은 git에 올라가지 않습니다.

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
ALLOWED_USER_ID=            # 앱을 쓸 Clerk 사용자 ID(user_...). 비어 있으면 모든 사용자를 거부합니다.

# Neon
DATABASE_URL=

# Claude
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=            # 선택. 기본값 claude-opus-5-5

# Notion
NOTION_TOKEN=               # Internal Integration 토큰
NOTION_DATABASE_ID=         # "AI 뉴스" 데이터베이스 ID
NOTION_MCP_URL=             # 선택. HTTP로 띄운 Notion MCP 서버에 연결할 때만
NOTION_MCP_AUTH_TOKEN=      # 선택. 위 HTTP 서버의 인증 토큰
```

`ALLOWED_USER_ID`는 한 번 로그인한 뒤 Clerk 대시보드의 Users 화면에서 확인할 수 있습니다.

### 4. 노션 데이터베이스 준비

1. [Notion Integrations](https://www.notion.so/profile/integrations)에서 Internal Integration을 만들고 토큰을 `NOTION_TOKEN`에 넣습니다.
2. 노션에 "AI 뉴스" 데이터베이스를 만들고 아래 속성을 추가합니다. 속성 이름과 종류가 정확히 같아야 합니다.

   | 속성 이름 | 종류 |
   |---|---|
   | 제목 | 제목(title) |
   | 카테고리 | 텍스트 |
   | 출처 | 텍스트 |
   | 원문 | URL |
   | 발행일 | 날짜 |

3. 데이터베이스의 **연결(Connections)** 메뉴에서 만든 통합을 추가합니다.
4. 데이터베이스 URL에 있는 32자리 ID를 `NOTION_DATABASE_ID`에 넣습니다.

속성 이름을 바꾸려면 `lib/notion-mcp.ts`의 `PROPERTY`도 함께 고칩니다.

### 5. DB 스키마 반영

```bash
npx drizzle-kit push
```

기본 카테고리 5개(모델·연구 / 제품·서비스 출시 / 투자·비즈니스 / 정책·규제·윤리 / 하드웨어·인프라)는 처음 뉴스를 가져올 때 자동으로 만들어집니다.

### 6. 실행

```bash
npm run dev
```

[http://localhost:3000/dashboard](http://localhost:3000/dashboard)를 열고 로그인한 뒤 [뉴스 가져오기]를 누릅니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 (localhost:3000) |
| `npm run build` | 프로덕션 빌드. 타입 검사도 함께 합니다. |
| `npm run start` | 빌드한 앱 실행 |
| `npm run lint` | ESLint 검사 |
| `npx drizzle-kit push` | 스키마를 Neon DB에 반영 |
| `npx drizzle-kit studio` | DB 내용 확인 |

테스트 프레임워크는 없습니다. `npm run build`와 `npm run lint` 통과, 그리고 PRD 13장 인수 기준으로 확인합니다.

## 동작 방식

### 뉴스 가져오기

```
[뉴스 가져오기] → 서버 액션 fetchNews()
  → RSS 2개를 병렬로 읽기 (피드마다 최근 24시간, 최대 10건)
  → DB에 있는 URL 제외
  → 새 기사를 5건씩 묶어 Claude에 병렬 요청 (한국어 제목, 3줄 요약, 카테고리 ID)
  → 성공한 기사만 DB에 저장 → 알림 + 목록 갱신
```

- 피드 하나가 실패해도 다른 피드는 계속 처리합니다.
- Claude가 거절(`refusal`)하면 그 묶음을 실패로 처리하고, 출력이 잘리면(`max_tokens`) 묶음을 반으로 나눠 다시 보냅니다.
- Claude가 돌려준 카테고리 ID가 실제로 없으면 '미분류'로 둡니다.

### 노션 저장

```
[뉴스 저장] → 서버 액션 saveToNotion(articleId)
  → Notion MCP 서버에 연결 → 페이지 생성 (속성 + 3줄 요약 + 원문 북마크)
  → 연결 종료 → 기사에 notionPageId, notionSavedAt 기록
```

- 기본은 stdio 방식으로, 앱 서버가 Notion MCP 서버를 하위 프로세스로 실행합니다.
- `NOTION_MCP_URL`이 있으면 그 주소의 Notion MCP 서버에 HTTP로 연결합니다. 코드를 바꾸지 않고 환경변수로만 전환합니다.

## 폴더 구조

```
app/
  dashboard/page.tsx      뉴스 대시보드 (가져오기 버튼, 검색, 필터, 카드 목록)
  sign-in/page.tsx        로그인 (Clerk 모달을 자동으로 엶)
  layout.tsx              ClerkProvider, 헤더, 토스트
components/               카드, 필터, 버튼, 대화상자 등 화면 컴포넌트
  ui/                     shadcn/ui 컴포넌트
lib/
  auth.ts                 requireUser(): 로그인과 ALLOWED_USER_ID 확인
  dashboard-url.ts        대시보드 주소(?category=, ?q=, ?page=) 읽기와 만들기
  feeds.ts                RSS 피드 읽기
  claude.ts               Claude 번역·요약·분류
  notion-mcp.ts           Notion MCP 클라이언트
  news-actions.ts         서버 액션 fetchNews()
  notion-actions.ts       서버 액션 saveToNotion()
  category-actions.ts     서버 액션 createCategory()
  db/schema.ts            Drizzle 스키마 (categories, articles)
proxy.ts                  /sign-in을 뺀 모든 경로를 로그인으로 보호
```

## 진행 상황

PRD 11장 마일스톤 기준입니다.

- [x] 프로젝트 생성, Clerk 로그인
- [x] DB 스키마와 기본 카테고리
- [x] RSS 수집과 Claude 처리
- [x] 대시보드 카드 목록, 카테고리 필터, 키워드 검색, 페이지 나누기, 카테고리 추가
- [x] 노션 저장
- [ ] 카테고리 관리 페이지(`/categories`: 수정, 삭제)
- [ ] Vercel 배포
