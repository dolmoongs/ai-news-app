# UI 가이드: AI 뉴스 수집기

이 문서는 'AI 뉴스 수집기'의 화면을 만들 때 따르는 기준입니다. 기능과 화면 구성은 `PRD.md`(4장, 9장)를 따르고, 이 문서는 **어떻게 보이고 움직이는지**를 정합니다. 스타일은 Tailwind CSS v4 유틸리티 클래스와 shadcn/ui(`base-nova`) 컴포넌트로 만듭니다.

메인 화면은 뉴스를 카드로 보여 주는 대시보드(`/dashboard`)입니다. 카드 목록 위에 키워드 검색창과 카테고리 칩이 있고, 칩 줄 맨 끝에 카테고리 추가 버튼이 있습니다.

---

## 1. 디자인 원칙

1. **읽기가 먼저입니다.** 화면의 주인공은 한국어 제목과 3줄 요약입니다. 장식(그라데이션, 큰 그림자, 화려한 색)은 쓰지 않습니다.
2. **색은 무채색만 씁니다.** 회색 계열 토큰으로 위계를 만들고, 빨간색(`destructive`)은 오류에만 씁니다.
3. **주요 동작은 하나만 강조합니다.** 채워진 검은 버튼(`variant="default"`)은 [뉴스 가져오기]와 대화상자의 확인 버튼에만 씁니다. 나머지는 `outline`이나 `ghost`입니다.
4. **상태는 항상 보이게 합니다.** 오래 걸리는 작업(뉴스 가져오기, 노션 저장)은 진행 중, 성공, 실패를 모두 화면에 표시합니다.
5. **클릭할 수 없는 것은 클릭할 수 있어 보이면 안 됩니다.** hover와 focus 스타일은 눌러서 무언가 일어나는 곳에만 줍니다. 뉴스 카드는 어디를 눌러도 원문이 열리므로 카드에 hover 효과가 있습니다(4.6).

---

## 2. 기반 토큰

### 2.1 색

색은 `app/globals.css`에 정의된 의미 토큰만 씁니다. `bg-gray-100`, `text-black`, `#333` 같은 직접 지정 색은 쓰지 않습니다. 토큰만 쓰면 나중에 다크 모드(`.dark` 토큰은 이미 정의되어 있음)를 켜도 따로 고칠 것이 없습니다.

| 용도 | 클래스 |
|---|---|
| 페이지 배경 | `bg-background` |
| 기본 글자 | `text-foreground` |
| 보조 글자(메타 정보, 설명, 도움말) | `text-muted-foreground` |
| 카드 요약(제목보다 한 단계 연하게) | `text-foreground/75` |
| 카드 | `bg-card text-card-foreground` + 1px 테두리(`Card` 기본값 `ring-1 ring-foreground/10`) |
| 선택된 칩, 주요 버튼 | `bg-primary text-primary-foreground` |
| 카테고리 배지 | `bg-secondary text-secondary-foreground` |
| hover 배경 | `hover:bg-muted` |
| 구분선 | `border` (기본 색이 `border-border`로 지정되어 있음) |
| 오류 문구, 위험한 동작 | `text-destructive`, `variant="destructive"` |
| 포커스 링 | `focus-visible:ring-3 focus-visible:ring-ring/50` |

다크 모드는 `<html>`의 `dark` 클래스로 켭니다(`@custom-variant dark`). 위 토큰만 쓰면 다크 모드에서도 따로 고칠 것이 없습니다. 토큰으로 안 되는 곳에만 `dark:` 클래스를 덧붙입니다.

- 전환: 헤더 오른쪽 위의 `components/ThemeToggle.tsx`. 누를 때마다 다크/라이트를 오갑니다.
- 저장: 고른 값은 `localStorage`의 `theme`에 저장합니다. 저장된 값이 없으면 운영체제 설정(`prefers-color-scheme`)을 따릅니다.
- 깜빡임 방지: 루트 레이아웃 `<head>`의 인라인 스크립트(`lib/theme.ts`의 `THEME_INIT_SCRIPT`)가 첫 화면을 칠하기 전에 클래스를 붙입니다. 쿠키나 `cookies()`로 읽지 않습니다(정적 셸이 깨짐).
- 현재 테마가 필요한 클라이언트 컴포넌트는 `lib/use-theme.ts`의 `useTheme()`을 씁니다. 서버에서는 `null`이므로, 아이콘처럼 보이는 것만 다른 경우는 `dark:hidden`/`hidden dark:block`으로 처리합니다.

### 2.2 글꼴과 글자 크기

한국어를 읽기 편하게 하는 규칙을 먼저 정합니다.

- 한국어 문장에는 `break-keep`(`word-break: keep-all`)을 붙여서 단어 중간에서 줄이 바뀌지 않게 합니다. 제목, 요약, 빈 상태 안내 문구에 모두 씁니다.
- 제목에는 `text-pretty`를 붙여서 마지막 줄에 한두 글자만 남지 않게 합니다.
- 숫자(기사 수)에는 `tabular-nums`를 붙여서 자릿수가 바뀌어도 폭이 흔들리지 않게 합니다.

| 요소 | 클래스 |
|---|---|
| 페이지 제목(`h1`) | `text-2xl font-semibold tracking-tight` |
| 페이지 설명 | `text-sm text-muted-foreground` |
| 카드 제목(`h2`) | `text-lg font-semibold leading-[1.45] tracking-[-0.01em] text-pretty break-keep line-clamp-3` |
| 카드 요약 | `text-sm leading-[1.7] break-keep text-foreground/75` |
| 메타 정보(출처, 날짜) | `text-xs text-muted-foreground`, 출처만 `font-semibold text-foreground` |
| 칩, 버튼 글자 | `text-sm` (버튼 컴포넌트 기본값) |
| 도움말, 오류 문구 | `text-sm text-muted-foreground` / `text-sm text-destructive` |

글꼴은 라틴 문자에 Geist, 한글에 시스템 한글 글꼴을 씁니다(Geist에는 한글 글리프가 없음). 설정은 `app/globals.css`의 `@theme inline`에 있는 `--font-sans`입니다.

```css
--font-sans: var(--font-geist-sans), "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif;
```

### 2.3 간격, 모서리, 그림자

| 항목 | 값 |
|---|---|
| 콘텐츠 폭 | `mx-auto w-full max-w-6xl px-4` (헤더와 같은 값) |
| 페이지 위아래 여백 | `py-8` |
| 페이지 안 구역 사이 | `gap-6` (`flex flex-col gap-6`) |
| 카드 그리드 간격 | `gap-4 lg:gap-6` |
| 카드 안쪽 여백 | `p-5`, 카드 아래 동작 영역은 `px-5 py-3` |
| 카드 안 요소 사이 | 메타 줄 → 제목 `mt-3`, 제목 → 요약 `mt-3`, 요약 줄 사이 `space-y-2` |
| 칩 사이 | `gap-2` |
| 모서리 | 카드 `rounded-xl`, 칩 `rounded-full`, 버튼과 입력창은 컴포넌트 기본값 |
| 그림자 | 쓰지 않습니다. 카드는 테두리로만 구분합니다. |

### 2.4 아이콘

아이콘은 `lucide-react`에서 가져옵니다. 버튼 안에서는 버튼 컴포넌트가 크기를 `size-4`로 맞춰 주므로 크기 클래스를 따로 붙이지 않습니다. 아이콘은 글자를 보조할 뿐이므로, 아이콘만 있는 버튼은 만들지 않습니다. 예외는 카드의 [X] 삭제 버튼(4.9)과 헤더의 테마 전환 버튼(`Sun`/`Moon`) 둘뿐이고, 이 버튼들에는 `aria-label`과 `title`로 이름을 붙입니다.

| 용도 | 아이콘 |
|---|---|
| 뉴스 가져오기 | `RefreshCw` (진행 중에는 `animate-spin`) |
| 카테고리 추가 | `Plus` |
| 원문 보기 | `ExternalLink` |
| 뉴스 저장(노션에 저장) | `BookmarkPlus` |
| 저장됨 | `Check` |
| 검색 | `Search` |
| 뉴스 삭제 | `X` |
| 저장 중, 추가 중, 검색 중, 삭제 중 | `LoaderCircle` + `animate-spin` |
| 빈 상태 | `Newspaper` |

### 2.5 사용할 shadcn/ui 컴포넌트

이미 있는 것은 `button`뿐입니다. 대시보드를 만들 때 아래 컴포넌트를 추가합니다.

```bash
npx shadcn@latest add card badge dialog input textarea label skeleton
```

`base-nova` 스타일은 Radix가 아니라 Base UI 기반입니다. 다른 요소로 바꿔 그릴 때는 `asChild` 대신 `render` prop을 씁니다. 링크를 버튼 모양으로 만들 때는 `components/ui/button.tsx`가 내보내는 `buttonVariants()`를 `<Link className={...}>`에 붙이는 방법이 가장 간단합니다. 컴포넌트를 추가한 뒤에는 생성된 파일에서 실제 props를 확인합니다.

`Badge`는 Base UI 훅(`useRender`)을 쓰므로 서버 컴포넌트에서는 컴포넌트 대신 `<span className={badgeVariants({ variant: "secondary" })}>`처럼 스타일만 가져다 씁니다.

---

## 3. 앱 셸

모든 페이지에 공통으로 들어가는 틀입니다. 루트 레이아웃(`app/layout.tsx`)에 있습니다.

```
AI 뉴스 수집기                           카테고리 관리   (☾/☀)  (사용자)
──────────────────────────────────────────────────────────────────────
                          (페이지 내용)
──────────────────────────────────────────────────────────────────────
              Copyright 2026 AI 뉴스 수집기. Powered by Claude.
```

- 헤더: `border-b`, 높이 `h-14`, 안쪽은 콘텐츠 폭(`max-w-6xl px-4`)에 맞춥니다. 화면을 내려도 따라오지 않습니다(sticky 아님).
- 왼쪽: 앱 이름 'AI 뉴스 수집기' (`font-semibold`, `/`로 가는 링크).
- 오른쪽: [카테고리 관리] 링크(`buttonVariants({ variant: "ghost", size: "sm" })`, M6에서 추가), 테마 전환 버튼(`variant="ghost" size="icon"`, 라이트일 때 `Moon`, 다크일 때 `Sun`, 이름은 "다크 모드로 전환"/"라이트 모드로 전환"), Clerk `UserButton`. Clerk 화면은 `ClerkProvider`의 `appearance.variables`에 색 토큰(`var(--…)`)을 넘겨서 테마를 따라가게 합니다.
- 푸터: 컴포넌트는 `components/SiteFooter.tsx`이고 루트 레이아웃에서 `{children}` 바로 아래에 둡니다. `border-t`, 안쪽은 콘텐츠 폭(`max-w-6xl px-4`)에 맞추고 위아래 여백은 `py-6`입니다. 문구 "Copyright 2026 AI 뉴스 수집기. Powered by Claude."를 `text-center text-sm text-muted-foreground`로 가운데에 둡니다. 링크나 버튼이 없어서 hover와 focus 스타일은 주지 않습니다. 페이지 `main`이 `flex-1`이라 내용이 짧아도 푸터는 화면 맨 아래에 붙습니다. 연도는 Cache Components 때문에 `new Date()`로 구하지 않고 글자로 적어 둡니다.
- 토스트: `components/ui/sonner.tsx`의 `<Toaster />`를 루트 레이아웃에 한 번만 둡니다. shadcn `sonner` 컴포넌트와 스타일은 같지만, 원본은 `next-themes` 패키지가 필요해서 그 부분만 빼고 `useTheme()`으로 현재 테마를 넘기도록 직접 두었습니다. 띄울 때는 `sonner`의 `toast`를 씁니다.

---

## 4. 대시보드 (`/dashboard`)

### 4.1 화면 구성

위에서 아래로 **페이지 제목 → 검색창 → 카테고리 칩 → 카드 그리드** 순서입니다. 대시보드에는 다음이 **모두** 있어야 합니다. 카드만 있고 카테고리 칩 줄이 없으면 완성된 화면이 아닙니다.

1. 페이지 제목, 그 옆의 총 뉴스 수 배지, [뉴스 가져오기] 버튼(4.2)
2. **키워드 검색창**과 [검색] 버튼(4.8)
3. 카드 목록 바로 위의 **카테고리 칩 줄**과, 그 줄 **맨 끝의 [+ 카테고리 추가] 버튼**(4.3, 4.4)
4. 뉴스 카드 그리드(4.5, 4.6). 기사가 없을 때는 빈 상태 안내(5장)

```
최신 AI 뉴스 (총 12개의 뉴스)                         [⟳ 뉴스 가져오기]
TechCrunch와 The Verge의 AI 기사를 한국어로 요약했습니다.

[ 키워드로 검색 (예: OpenAI)        ] [⌕ 검색]

(전체 12) (모델·연구 4) (제품·서비스 출시 3) (투자·비즈니스 2)
(정책·규제·윤리 1) (하드웨어·인프라 1) (미분류 1) (+ 카테고리 추가)

┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   카드      │  │   카드      │  │   카드      │
└─────────────┘  └─────────────┘  └─────────────┘
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   카드      │  │   카드      │  │   카드      │
└─────────────┘  └─────────────┘  └─────────────┘
```

```tsx
<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
  {/* 페이지 제목 + 뉴스 가져오기 */}
  {/* 검색창 */}
  {/* 카테고리 칩 */}
  {/* 카드 그리드 */}
</main>
```

### 4.2 페이지 제목과 [뉴스 가져오기]

- 감싸는 요소: `flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between`
- 왼쪽: `h1` "최신 AI 뉴스"와 설명 한 줄. `h1` 바로 오른쪽에 총 뉴스 수 배지가 있습니다(아래 표).
- 오른쪽: [뉴스 가져오기] 버튼(`variant="default" size="lg"`, 아이콘 `RefreshCw`). 모바일에서는 `w-full sm:w-auto`로 꽉 채웁니다.

버튼 상태(FETCH-6, FETCH-7):

| 상태 | 표시 |
|---|---|
| 기본 | `RefreshCw` + "뉴스 가져오기" |
| 진행 중 | 버튼 비활성화(`disabled`, `aria-busy="true"`), 아이콘에 `animate-spin`, 글자 "가져오는 중…". 버튼 아래에 `text-xs text-muted-foreground`로 "번역과 요약에 1분쯤 걸릴 수 있습니다."를 보여 줍니다. 카드 그리드 맨 앞에는 자리 표시 카드를 넣습니다(5장 '뉴스 가져오는 중'). |
| 끝남 | 버튼이 기본 상태로 돌아가고, 목록이 갱신되며, 토스트를 띄웁니다(7장 문구 참고). |

총 뉴스 수 배지(PRD LIST-10). 컴포넌트는 `components/NewsCountBadge.tsx`입니다.

| 항목 | 규칙 |
|---|---|
| 배치 | `h1`과 배지를 `flex flex-wrap items-center gap-x-3 gap-y-1`로 묶습니다. 화면이 좁으면 배지가 제목 아래로 내려갑니다. 배지는 `h1` 밖에 둡니다(제목 글자에 숫자가 섞이지 않게). |
| 모양 | 카테고리 배지와 같은 `badgeVariants({ variant: "secondary" })`에 `tabular-nums`. 서버 컴포넌트라 `Badge` 대신 `<span>`에 스타일만 씁니다(2.5). 클릭할 수 없습니다. |
| 숫자 | 카테고리 필터와 검색어와 상관없이 DB에 있는 뉴스 전체 수입니다. 필터·검색 기준 수는 칩과 검색 결과 줄이 보여 줍니다. 천 단위에는 쉼표를 넣습니다(`1,234`). 0개일 때도 "총 0개의 뉴스"로 보여 줍니다. |
| 불러오는 중 | 로그인 확인과 DB 조회를 하므로 `<Suspense>`로 감싸고, 같은 크기의 `Skeleton`(`h-5 w-24 rounded-4xl`)을 먼저 그립니다. 제목과 버튼은 정적 셸에 남습니다. |
| 갱신 | 뉴스를 가져오거나 지우면 서버 액션의 `refresh()`로 다시 그려져 숫자가 바뀝니다. |
| 실패 | 개수를 세지 못하면 배지만 빼고 나머지 화면은 그대로 보여 줍니다. |

### 4.3 카테고리 칩

카드 목록 바로 위에 둡니다. 칩을 고르면 그 카테고리 기사만 보이고, 고른 값은 URL 쿼리 `?category=`에 남습니다(LIST-4, LIST-5).

**순서**: 전체 → 카테고리들(DB에 등록된 순서) → 미분류 → **[+ 카테고리 추가]**

- 칩 줄은 `<nav aria-label="카테고리">` 안의 `flex flex-wrap gap-2`입니다. 모든 화면 크기에서 줄바꿈으로 처리합니다. 가로 스크롤로 만들면 맨 끝의 추가 버튼이 화면 밖으로 숨기 때문입니다.
- 필터 칩은 주소를 바꾸므로 `<button>`이 아니라 `next/link`의 `<Link>`로 만듭니다. 고른 칩에는 `aria-current="page"`를 붙이고, 칩을 눌러도 화면이 맨 위로 튀지 않게 `scroll={false}`를 줍니다.
  - 전체: `/dashboard` (쿼리 없음)
  - 카테고리: `/dashboard?category=<id>`
  - 미분류: `/dashboard?category=uncategorized`
  - 검색 중이면 검색어(`q`)는 그대로 둡니다. 예: `/dashboard?category=3&q=openai`
- 칩마다 기사 수를 이름 뒤에 작게 붙입니다(LIST-6). 검색 중에는 검색 결과 기준으로 셉니다.
- 카테고리 이름은 최대 50자이므로, 이름 부분에 `max-w-48 truncate`를 걸고 `title`에 전체 이름을 넣습니다.
- [+ 카테고리 추가]는 필터가 아니라 동작이므로 `<button>`입니다. 누르면 4.4의 대화상자가 열립니다. 점선 테두리로 필터 칩과 구분합니다.

```tsx
import { cn } from "cn"; // lib/utils.ts와 같은 패키지

const chip =
  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const chipIdle =
  "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground";
const chipActive = "border-primary bg-primary text-primary-foreground";
const chipAdd =
  "border-dashed border-border bg-transparent text-muted-foreground hover:border-foreground/30 hover:bg-muted hover:text-foreground";

// 필터 칩
<Link
  href="/dashboard?category=3"
  aria-current={isActive ? "page" : undefined}
  className={cn(chip, isActive ? chipActive : chipIdle)}
>
  <span className="max-w-48 truncate" title={name}>{name}</span>
  <span className="text-xs tabular-nums opacity-70">{count}</span>
</Link>

// 추가 버튼(칩 줄의 마지막)
<button type="button" className={cn(chip, chipAdd)}>
  <Plus className="size-3.5" aria-hidden />
  카테고리 추가
</button>
```

### 4.4 카테고리 추가 대화상자

[+ 카테고리 추가]를 누르면 shadcn `Dialog`가 열립니다. 수정과 삭제는 대시보드에서 하지 않고 `/categories` 페이지에서 합니다.

```
카테고리 추가
추가한 카테고리는 다음 뉴스 가져오기부터 분류에 쓰입니다.

이름
[ 예: 로보틱스                         ]

설명 (선택)
[ 예: 로봇, 자율주행, 물리 AI 관련 기사 ]
[                                      ]
Claude가 기사를 분류할 때 참고합니다.

                              [취소] [추가]
```

| 요소 | 규칙 |
|---|---|
| 폭 | `sm:max-w-md` |
| 이름 | `Input`, 필수, `maxLength={50}`, 열리면 자동으로 포커스 |
| 설명 | `Textarea`, 선택, `rows={3}`, 아래에 도움말(`text-sm text-muted-foreground`) |
| 버튼 | 오른쪽 정렬. [취소] `variant="outline"`, [추가] `variant="default"` |
| 추가 중 | 두 버튼 비활성화, [추가]에 `LoaderCircle animate-spin` + "추가 중…" |
| 오류(CAT-5) | 입력창에 `aria-invalid`를 걸고(테두리가 빨간색으로 바뀜), 바로 아래에 `text-sm text-destructive`로 문구를 보여 주고, 이름 입력창으로 포커스를 옮깁니다. 대화상자는 닫지 않고, 입력한 값도 지우지 않습니다. |
| 저장 실패 | 버튼 위에 `role="alert"`로 "카테고리를 추가하지 못했습니다. 다시 시도해 주세요."를 보여 줍니다. |
| 성공 | 대화상자를 닫고 토스트를 띄웁니다. 새 칩은 '미분류' 앞에 나타납니다. 필터는 바꾸지 않습니다. |
| 다시 열기 | 닫았다가 다시 열면 입력값과 오류가 모두 초기화됩니다. |

저장은 서버 액션으로 합니다(데이터 변경은 서버 액션으로만 함).

### 4.5 뉴스 카드 그리드

- 그리드: `<ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">`, 카드 하나는 `<li>` 하나입니다(모바일 1열, 태블릿 2열, 데스크톱 3열. LIST-1).
- 정렬: 발행일 최신순(LIST-2).
- 같은 줄의 카드는 높이가 같아지고, 아래 동작 영역(원문 보기, 뉴스 저장)은 항상 카드 바닥에 붙습니다.
- 페이지 나누기: 한 페이지에 카드 **9개**(데스크톱 3열 × 3줄)를 보여 줍니다. 페이지는 URL 쿼리 `?page=`에 남고, 카테고리 필터, 검색어와 함께 씁니다(`?category=3&q=openai&page=2`). 1페이지는 `?page=`를 생략합니다. 카테고리 칩을 누르면 1페이지로 돌아갑니다. 없는 페이지 번호면 마지막 페이지를 보여 줍니다.
- 페이지 이동은 그리드 바로 아래 가운데에 `<nav aria-label="페이지">`로 둡니다. 순서는 [« 처음] [‹ 이전] → 페이지 번호 → [다음 ›] [끝 »]입니다. 예: 100페이지 중 50페이지면 `[처음][이전] 1 … 48 49 [50] 51 52 … 100 [다음][끝]`.
  - 첫 페이지(1)와 마지막 페이지는 항상 보여 주고, 현재 페이지 앞뒤로 2페이지씩 보여 줍니다. 첫·마지막 페이지와 가운데 번호가 이어지지 않으면 그 사이에 "…"를 넣습니다.
  - 처음·이전·다음·끝은 `ghost` 버튼 모양 링크입니다. 번호는 `min-w-8` 링크이고, 현재 페이지는 `outline` 모양에 `aria-current="page"`, 나머지는 `ghost`입니다.
  - 1페이지에서는 [처음]과 [이전], 마지막 페이지에서는 [다음]과 [끝]을 링크 없이 흐리게(`opacity-50`, `aria-disabled`) 둡니다.
  - 페이지가 하나뿐이어도 그립니다. 이때는 번호 [1]만 보이고 처음·이전·다음·끝은 모두 비활성입니다. 기사가 하나도 없어 빈 상태 안내가 나올 때는 그리지 않습니다. 페이지를 바꾸면 화면 맨 위로 이동합니다(칩과 달리 `scroll={false}`를 주지 않음).

### 4.6 뉴스 카드

```
┌─────────────────────────────────┐
│ [썸네일 16:9, 있을 때만]    [X] │
│                                 │
│ TechCrunch  11월 28일  [모델·연구]
│                                 │
│ 한국어 제목이 들어가는 자리.     │
│ 길면 세 줄까지 보여 줍니다       │
│                                 │
│ • 요약 첫째 줄                   │
│ • 요약 둘째 줄                   │
│ • 요약 셋째 줄                   │
├─────────────────────────────────┤
│ 원문 보기 ↗          [뉴스 저장] │
└─────────────────────────────────┘
```

눈이 가는 순서는 **제목 → 요약 → 출처·날짜·카테고리**입니다. 제목은 크고 진하게, 요약은 한 단계 연하게, 메타 줄은 작고 조용하게 둡니다.

shadcn `Card`로 만들고, 기본 스타일이 아래 표와 다르면 `className`으로 맞춥니다.

| 부분 | 규칙 |
|---|---|
| 카드 | `Card`에 `relative h-full gap-0 py-0`. 안쪽 여백은 본문 영역과 동작 영역이 각각 가집니다. 테두리, 모서리, 배경은 `Card` 기본값을 씁니다. |
| 클릭 영역 | 카드 어디를 눌러도 원문이 새 탭에서 열립니다. 제목 링크의 `after:absolute after:inset-0`이 카드를 덮습니다. 덮개 위에서 따로 동작해야 하는 것([X], [뉴스 저장], 툴팁이 있는 날짜와 카테고리 배지)에는 `relative z-10`을 줍니다. 제목 뒤에 오는 다른 요소에는 `position`을 주지 않습니다(덮개 위로 올라와 클릭이 막힘). |
| hover | 눌렀을 때 원문이 열리는 곳에서만 반응합니다(기준 `h2 a:hover`. [X]나 [뉴스 저장] 위에서는 반응 없음). 테두리가 진해지고(`ring-foreground/30`), 제목에 밑줄이 생기고, 썸네일이 3% 커지고(`scale-[1.03]`), "원문 보기"가 진해지며 아이콘이 오른쪽 위로 2px 움직입니다. 움직임은 200~300ms이고 `motion-safe`에서만 부드럽게 전환합니다. 그림자와 카드 들어 올리기는 쓰지 않습니다. |
| [X] 삭제 버튼 | 카드 오른쪽 위에 `absolute top-4 right-4`로 고정합니다(4.9). 썸네일이 있으면 그 위에 놓이고, 없으면 메타 줄 오른쪽에 놓이므로 이때는 메타 줄에 `pr-8`을 주어 겹치지 않게 합니다. |
| 썸네일 | `imageUrl`이 있을 때만 보여 줍니다. 없으면 자리를 비우지 않고 생략합니다. `next/image`에 `unoptimized`(RSS 이미지 호스트가 제각각이라 도메인 설정 없이 원본 주소를 씀), `width={1200} height={675}`. `aspect-video overflow-hidden border-b bg-muted`인 `div`로 감싸고 이미지는 `size-full object-cover`로 채웁니다(hover에서 커져도 본문을 침범하지 않게). 처음 화면에 바로 보이는 첫 줄 카드 3개는 `loading="eager"`, 나머지는 `lazy`. 제목이 바로 아래에 있으므로 `alt=""`. |
| 본문 영역 | `flex flex-1 flex-col p-5` |
| 메타 줄 | `flex items-center gap-2 text-xs text-muted-foreground`. 출처, 날짜, 카테고리 배지 순서. 출처는 `font-semibold text-foreground`로 진하게. 사이에 가운뎃점(·)을 넣지 않고 간격으로 나눕니다. |
| 카테고리 배지 | `Badge variant="secondary"`. 미분류는 `variant="outline"`에 `text-muted-foreground`로 덜 눈에 띄게. 이름이 길면 `max-w-40 truncate`. 클릭할 수 없습니다. |
| 출처 이름 | `techcrunch` → "TechCrunch", `theverge` → "The Verge" |
| 날짜 | `<time dateTime={ISO 문자열}>`. 표시는 "11월 28일", `title`에 전체 날짜와 시각. `publishedAt`이 없으면 날짜를 생략합니다. |
| 제목 | `<h2>`, 2.2의 카드 제목 클래스. 안에 원문 링크 `<a target="_blank" rel="noopener noreferrer">`를 두고, 화면 낭독기용 `<span className="sr-only">(새 탭에서 열림)</span>`을 붙입니다. 카드의 원문 링크는 이것 하나입니다. |
| 요약 | `summaryKo`를 줄바꿈으로 나눠 `<ul className="list-disc space-y-2 pl-4 text-sm leading-[1.7] break-keep text-foreground/75 marker:text-foreground/30">`에 넣습니다. 3줄을 모두 보여 주고 자르지 않습니다. |
| 동작 영역 | `CardFooter`에 `mt-auto justify-between bg-transparent px-5 py-3`. 위 구분선만 두고 배경색은 깔지 않습니다. |
| 원문 보기 | 링크가 아니라 "카드를 누르면 원문이 열린다"는 표시입니다. `<span aria-hidden>`에 `pointer-events-none inline-flex items-center gap-1 text-sm text-muted-foreground`, 뒤에 `ExternalLink`(`size-3.5`). 누르면 제목 링크의 덮개가 받습니다. |

날짜는 `Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" })`로 만듭니다. Vercel 서버는 UTC로 동작하므로 `timeZone`을 꼭 지정합니다. "3시간 전" 같은 상대 시간은 현재 시각이 필요해서 Cache Components와 맞지 않으므로 쓰지 않습니다.

### 4.7 [뉴스 저장] 버튼

카드의 기사를 노션 데이터베이스에 페이지로 저장하는 버튼입니다(PRD 4.6 NOTION). 컴포넌트는 `components/SaveToNotionButton.tsx`입니다.

| 상태 | 표시 |
|---|---|
| 기본 | `Button variant="outline" size="sm"`, `BookmarkPlus` + "뉴스 저장" |
| 저장 중 | 비활성화, `LoaderCircle animate-spin` + "저장 중…" |
| 저장됨(NOTION-5) | 버튼이 아니라 글자로 바꿉니다. `inline-flex h-7 items-center gap-1 text-sm text-muted-foreground`, `Check` + "저장됨". 높이를 버튼(`h-7`)과 같게 해서 바뀔 때 카드가 흔들리지 않게 합니다. 성공 토스트를 띄우고, 다시 누를 수 없습니다. |
| 실패(NOTION-6) | 기본 상태로 돌아가고 오류 토스트를 띄웁니다. 다시 누르면 재시도합니다. |

비활성화된 버튼(반투명)으로 "저장됨"을 표시하지 않습니다. 고장 난 것처럼 보이기 때문입니다.

### 4.8 키워드 검색

페이지 제목과 카테고리 칩 사이에 검색창을 둡니다. 검색어를 입력하고 [검색]을 누르거나 Enter를 치면 그 키워드가 들어 있는 기사만 보여 줍니다. 컴포넌트는 `components/SearchForm.tsx`입니다.

```
[ 키워드로 검색 (예: OpenAI)        ] [⌕ 검색]
```

| 요소 | 규칙 |
|---|---|
| 감싸는 요소 | `<form role="search">`에 `flex w-full gap-2 sm:max-w-md`. 모바일에서는 꽉 찬 폭입니다. |
| 입력창 | `Input type="search"`, `maxLength={100}`, 자리 표시 문구 "키워드로 검색 (예: OpenAI)". 보이는 라벨 대신 `sr-only` 라벨 "뉴스 검색"을 붙입니다. |
| 버튼 | `Button variant="outline"`, `Search` + "검색". 주요 동작이 아니므로 채운 버튼을 쓰지 않습니다. |
| 검색 중 | 버튼 비활성화(`aria-busy="true"`), `LoaderCircle animate-spin` + "검색 중…". 결과가 올 때까지 이전 목록을 그대로 보여 주고, 입력창의 포커스도 유지합니다. |
| 주소 | 검색어는 URL 쿼리 `?q=`에 남습니다. 고른 카테고리는 유지하고 1페이지부터 보여 줍니다(`?category=3&q=openai`). 빈 검색어로 검색하면 `q`를 지웁니다. 칩처럼 화면이 맨 위로 튀지 않게 합니다. |
| 찾는 범위 | 한국어 제목, 한국어 요약, 원제(영어)에서 대소문자를 가리지 않고 찾습니다. 공백으로 나눈 단어가 **모두** 들어 있는 기사만 찾습니다(예: `Apple 소송`). 앞뒤 공백은 지우고, 연속 공백은 하나로 줄이고, 100자까지만 씁니다. |
| 칩 | 검색 중에는 칩의 기사 수도 검색 결과 기준입니다. 칩을 누르면 검색어는 그대로 두고 카테고리만 바꿉니다. |
| 결과 줄 | 결과가 있으면 칩 줄과 카드 그리드 사이에 `text-sm text-muted-foreground`로 "'OpenAI' 검색 결과 N건 · 검색 지우기"를 보여 줍니다(`role="status"`, 검색어는 `font-medium text-foreground`). [검색 지우기]는 검색어만 지우고 카테고리는 남깁니다. 결과가 없으면 이 줄 대신 빈 상태 안내(5장)를 보여 줍니다. |
| 불러오는 중 | 검색창은 주소를 브라우저에서 읽으므로(`useSearchParams`) 정적 셸에서는 같은 크기의 `Skeleton`(`h-8`)을 먼저 그립니다. 그래서 검색해서 목록이 다시 그려져도 검색창은 사라지지 않습니다. |

### 4.9 [X] 삭제 버튼

카드 오른쪽 위에서 그 뉴스를 DB에서 지우는 버튼입니다(PRD LIST-9). 컴포넌트는 `components/DeleteNewsButton.tsx`이고, 서버 액션은 `lib/news-actions.ts`의 `deleteNews`입니다.

| 상태 | 표시 |
|---|---|
| 기본 | `Button variant="ghost" size="icon-sm"`(28px), `X` 아이콘만. 썸네일 위에서도 보이게 `bg-background/80 text-muted-foreground`, hover에서 `bg-background text-foreground`. `aria-label`과 `title`은 "뉴스 삭제". 빨간색은 쓰지 않습니다(2.1). |
| 삭제 중 | 비활성화(`aria-busy="true"`), `LoaderCircle animate-spin`. `aria-label`은 "삭제 중…" |
| 삭제됨 | 목록을 다시 그려 카드가 사라지고, 칩의 기사 수와 페이지 나누기도 바뀝니다. 다음 페이지의 카드가 앞으로 당겨집니다. 성공 토스트를 띄웁니다. |
| 실패 | 기본 상태로 돌아가고 오류 토스트를 띄웁니다. 카드는 그대로 남습니다. |

확인 대화상자 없이 바로 지웁니다. 노션에 저장한 페이지는 지우지 않습니다.

---

## 5. 상태 화면

| 상황 | 표시 |
|---|---|
| 기사가 하나도 없음(LIST-7) | 그리드 자리에 `flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center`. `bg-muted` 원 안에 `Newspaper` 아이콘, 제목 "아직 뉴스가 없습니다"(`font-medium`), 설명 "[뉴스 가져오기]를 눌러 시작하세요."(`text-sm text-muted-foreground`) |
| 고른 카테고리에 기사가 없음 | 같은 틀에 "이 카테고리에 해당하는 기사가 없습니다."와 [전체 보기] 링크. 칩 줄은 그대로 보여 줍니다. |
| 검색 결과 없음 | 같은 틀에 "'OpenAI'에 해당하는 기사가 없습니다."와 [검색 지우기] 링크(카테고리는 유지). 검색창과 칩 줄은 그대로 보여 줍니다. |
| 목록 불러오는 중 | 카드 목록을 `<Suspense>`로 감싸고, fallback으로 카드 9개 모양의 `Skeleton`을 그리드에 그립니다(썸네일, 메타 줄, 제목 2줄, 요약 3줄, 동작 영역 높이를 흉내 냄). 카드 하나의 모양은 `components/NewsCardSkeleton.tsx`입니다. |
| 뉴스 가져오는 중 | 카드 그리드 맨 앞에 같은 `NewsCardSkeleton`을 **한 줄**만 넣습니다(모바일 1개, 태블릿 2개, 데스크톱 3개). 기존 카드는 그 뒤에 그대로 둡니다. 빈 상태 안내가 나올 자리면 안내 대신 자리 표시 한 줄을 보여 줍니다. 진행 안내는 버튼 아래 문구가 맡으므로 자리 표시는 `aria-hidden`입니다. 끝나면(성공, 실패 모두) 사라집니다. |
| 알림 | `sonner` 토스트. 성공은 `toast.success`, 일부 실패는 `toast.warning`, 실패는 `toast.error`. 기본 위치(오른쪽 아래)를 씁니다. |

---

## 6. 반응형

| 폭 | 카드 열 | 페이지 제목 줄 | 칩 줄 |
|---|---|---|---|
| ~639px (모바일) | 1열 | 제목 아래에 [뉴스 가져오기]가 꽉 찬 폭으로 | 여러 줄로 감김 |
| 640~1023px (`sm`) | 2열 | 제목 왼쪽, 버튼 오른쪽 | 여러 줄로 감김 |
| 1024px~ (`lg`) | 3열, 간격 `gap-6` | 제목 왼쪽, 버튼 오른쪽 | 대체로 한두 줄 |

---

## 7. 문구

- 존댓말로 짧게 씁니다. 안내는 "~합니다", 권유는 "~하세요"로 끝냅니다.
- 버튼은 "명사 + 동작" 형태로 씁니다(뉴스 가져오기, 카테고리 추가).
- 진행 중 문구는 "~ 중…"으로 끝냅니다(말줄임표 한 글자 `…`).
- 개수는 "N건"으로 셉니다. 예외로 제목 옆 총 뉴스 수 배지는 "총 N개의 뉴스"로 씁니다.

| 위치 | 문구 |
|---|---|
| 페이지 제목 | 최신 AI 뉴스 |
| 페이지 설명 | TechCrunch와 The Verge의 AI 기사를 한국어로 요약했습니다. |
| 총 뉴스 수 배지 | 총 N개의 뉴스 |
| 가져오기 버튼 | 뉴스 가져오기 / 가져오는 중… |
| 가져오기 진행 안내 | 번역과 요약에 1분쯤 걸릴 수 있습니다. |
| 가져오기 완료 | 새 기사 N건 추가 |
| 가져오기 일부 실패 | 새 기사 N건 추가 (실패 M건) |
| 가져오기 새 기사 없음 | 새 기사가 없습니다 |
| 기존 기사 번역(토스트 설명) | 기존 기사 K건을 번역했습니다. |
| 피드 실패(토스트 설명) | The Verge 피드를 가져오지 못했습니다. |
| 가져오기 실패(모든 피드 실패, 오류) | 뉴스를 가져오지 못했습니다. 다시 시도해 주세요. |
| 칩 | 전체 / (카테고리 이름) / 미분류 / 카테고리 추가 |
| 추가 대화상자 제목 | 카테고리 추가 |
| 추가 대화상자 설명 | 추가한 카테고리는 다음 뉴스 가져오기부터 분류에 쓰입니다. |
| 이름 입력 예시 | 예: 로보틱스 |
| 설명 입력 예시 | 예: 로봇, 자율주행, 물리 AI 관련 기사 |
| 설명 도움말 | Claude가 기사를 분류할 때 참고합니다. |
| 이름 비었음 | 이름을 입력하세요. |
| 이름 중복 | 이미 있는 카테고리 이름입니다. |
| 이름 너무 김 | 이름은 50자 이하로 입력하세요. |
| 추가 실패 | 카테고리를 추가하지 못했습니다. 다시 시도해 주세요. |
| 추가 완료 | '로보틱스' 카테고리를 추가했습니다. |
| 원문 링크 | 원문 보기 |
| 노션 저장 버튼 | 뉴스 저장 / 저장 중… / 저장됨 |
| 노션 저장 완료 | 노션에 저장했습니다. |
| 노션 저장 실패 | 노션에 저장하지 못했습니다. 다시 시도해 주세요. |
| 삭제 버튼 | (스크린 리더, 툴팁) 뉴스 삭제 / 삭제 중… |
| 삭제 완료 | 뉴스를 삭제했습니다. |
| 삭제 실패 | 뉴스를 삭제하지 못했습니다. 다시 시도해 주세요. |
| 빈 상태 | 아직 뉴스가 없습니다 / [뉴스 가져오기]를 눌러 시작하세요. |
| 페이지 이동 | 처음 / 이전 / 다음 / 끝 / (스크린 리더) N페이지 |
| 필터 결과 없음 | 이 카테고리에 해당하는 기사가 없습니다. / 전체 보기 |
| 검색창 | (자리 표시) 키워드로 검색 (예: OpenAI) / (스크린 리더 라벨) 뉴스 검색 |
| 검색 버튼 | 검색 / 검색 중… |
| 검색 결과 | 'OpenAI' 검색 결과 N건 · 검색 지우기 |
| 검색 결과 없음 | 'OpenAI'에 해당하는 기사가 없습니다. / 검색 지우기 |

---

## 8. 접근성

- 모든 링크와 버튼에 포커스 링이 보여야 합니다. 직접 만든 칩도 버튼과 같은 `focus-visible:ring-3 focus-visible:ring-ring/50`을 씁니다.
- 고른 필터 칩에는 `aria-current="page"`를 붙입니다. 색만으로 선택 상태를 전달하지 않습니다.
- 검색창은 `<form role="search">`로 감싸고, 입력창에는 `sr-only` 라벨을 붙입니다. 자리 표시 문구만으로 라벨을 대신하지 않습니다.
- 새 탭으로 열리는 링크에는 "(새 탭에서 열림)"을 `sr-only`로 붙입니다.
- 뉴스 카드의 링크는 제목 하나라서 화면 낭독기가 기사 제목으로 읽습니다. 키보드 포커스가 오면 카드 전체에 포커스 링을 그립니다(`has-[h2_a:focus-visible]:ring-3`).
- 진행 중인 버튼에는 `aria-busy="true"`를 붙입니다. 결과는 토스트로 알립니다(`sonner`가 `aria-live`로 읽어 줌).
- 제목 구조: 페이지 `h1` 하나, 카드 제목은 `h2`.
- 칩 높이는 32px(`h-8`)로, 터치 대상 최소 크기(24px)를 넘깁니다.
- 보조 글자 색(`muted-foreground`)은 흰 배경에서 대비가 약 4.7:1로 WCAG AA를 만족합니다. 이보다 연한 색을 글자에 쓰지 않습니다.

---

## 9. 다른 화면

### 9.1 로그인 (`/sign-in`)

이미 구현되어 있습니다. 화면 가운데에 제목, 설명, [로그인] 버튼(`size="lg"`)이 있고, Clerk 로그인 모달이 자동으로 열립니다. 이 문서의 토큰과 문구 규칙을 그대로 따릅니다.

### 9.2 카테고리 관리 (`/categories`, M6)

대시보드와 같은 페이지 틀(`max-w-6xl`, `py-8`, `gap-6`)을 쓰되, 내용은 `max-w-2xl`로 좁혀 읽기 쉽게 합니다.

- 목록: 행마다 이름(`font-medium`), 설명(`text-sm text-muted-foreground`), 기사 수, [수정](`ghost`), [삭제](`ghost`, 글자 `text-destructive`). 행 사이는 `divide-y`.
- 추가 폼: 대시보드의 추가 대화상자와 같은 입력창, 문구, 오류 규칙을 씁니다.
- 삭제 확인: `alert-dialog`(그때 추가). "이 카테고리의 기사 N건은 미분류가 됩니다."를 보여 주고, 확인 버튼은 `variant="destructive"`.

---

## 10. 지금 코드와 다른 점

아직 이 문서대로 되어 있지 않은 부분입니다.

1. **헤더에 [카테고리 관리] 링크가 아직 없습니다.** PRD 9.2에 있는 항목으로, M6에서 `/categories`를 만들 때 함께 넣습니다.