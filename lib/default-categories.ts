import { count } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, type NewCategory } from "@/lib/db/schema";

/** 기본 카테고리(PRD CAT-6). 설명은 Claude가 분류할 때 참고한다. */
const DEFAULT_CATEGORIES: NewCategory[] = [
  { name: "모델·연구", description: "새 AI 모델 공개, 성능·벤치마크, 논문과 연구 결과" },
  {
    name: "제품·서비스 출시",
    description: "AI 기능이 들어간 앱·서비스·기능의 출시와 업데이트",
  },
  { name: "투자·비즈니스", description: "투자 유치, 인수합병, 실적, 파트너십, 경영진 인사" },
  { name: "정책·규제·윤리", description: "법·규제, 소송, 저작권, 안전·윤리 논란" },
  { name: "하드웨어·인프라", description: "AI 칩, 데이터센터, 클라우드, 전력 등 인프라" },
];

/**
 * 카테고리가 하나도 없을 때만 기본 카테고리 5개를 만든다.
 * 새로 만들었으면 true를 돌려준다. 호출하는 쪽에서 requireUser()로 권한을 확인한다.
 */
export async function ensureDefaultCategories(): Promise<boolean> {
  const [{ total }] = await db.select({ total: count() }).from(categories);
  if (total > 0) return false;

  // 동시에 두 번 호출돼도 이름 유니크 제약으로 한 번만 들어간다.
  const inserted = await db
    .insert(categories)
    .values(DEFAULT_CATEGORIES)
    .onConflictDoNothing()
    .returning({ id: categories.id });
  return inserted.length > 0;
}
