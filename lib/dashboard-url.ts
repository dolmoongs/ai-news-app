// 대시보드 주소(`/dashboard?category=&q=&page=`)를 읽고 만드는 함수들.
// DB를 쓰지 않으므로 클라이언트 컴포넌트(검색창)에서도 가져다 쓸 수 있다.

/** 대시보드 필터. "all"은 전체, "uncategorized"는 미분류, 숫자는 카테고리 ID다. */
export type CategoryFilter = "all" | "uncategorized" | number;

/** 주소에 담기는 목록 조건. keyword가 빈 문자열이면 검색하지 않는다. 페이지 번호는 따로 다룬다. */
export type DashboardQuery = { filter: CategoryFilter; keyword: string };

/** 검색어 최대 길이. 넘는 부분은 버린다. */
export const KEYWORD_MAX_LENGTH = 100;

/** 쿼리가 없는 대시보드 주소(전체 목록의 1페이지). */
export const DASHBOARD_PATH = "/dashboard";

const UNCATEGORIZED = "uncategorized";

type SearchParamValue = string | string[] | undefined;

function firstValue(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** URL 쿼리 `?category=`를 필터로 바꾼다. 알 수 없는 값이면 전체로 본다. */
export function parseCategoryFilter(value: SearchParamValue): CategoryFilter {
  const raw = firstValue(value);
  if (raw === UNCATEGORIZED) return "uncategorized";
  if (raw && /^\d+$/.test(raw)) {
    const id = Number(raw);
    if (Number.isSafeInteger(id) && id > 0) return id;
  }
  return "all";
}

/** URL 쿼리 `?page=`를 페이지 번호로 바꾼다. 알 수 없는 값이면 1페이지로 본다. */
export function parsePage(value: SearchParamValue): number {
  const raw = firstValue(value);
  if (raw && /^\d+$/.test(raw)) {
    const page = Number(raw);
    if (Number.isSafeInteger(page) && page > 0) return page;
  }
  return 1;
}

/**
 * URL 쿼리 `?q=`나 검색창 입력을 검색어로 바꾼다.
 * 연속된 공백은 하나로 줄이고 앞뒤 공백을 지우며, KEYWORD_MAX_LENGTH자까지만 쓴다. 없으면 빈 문자열이다.
 */
export function parseKeyword(value: SearchParamValue): string {
  return (firstValue(value) ?? "").replace(/\s+/g, " ").trim().slice(0, KEYWORD_MAX_LENGTH).trim();
}

/** 대시보드 주소. 전체 필터, 빈 검색어, 1페이지는 쿼리에서 생략한다. */
export function dashboardHref({ filter, keyword }: DashboardQuery, page = 1): string {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("category", String(filter));
  if (keyword) params.set("q", keyword);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${DASHBOARD_PATH}?${query}` : DASHBOARD_PATH;
}
