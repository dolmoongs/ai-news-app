"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";

export type CreateCategoryState =
  | { status: "idle" }
  | { status: "error"; field: "name" | "form"; message: string }
  | { status: "success"; name: string };

const createCategorySchema = z.object({
  name: z
    .string({ error: "이름을 입력하세요." })
    .trim()
    .min(1, "이름을 입력하세요.")
    .max(50, "이름은 50자 이하로 입력하세요."),
  description: z
    .string()
    .trim()
    .transform((value) => value || null),
});

/** 카테고리를 추가한다(PRD CAT-2, CAT-5). 추가한 카테고리는 다음 뉴스 가져오기부터 분류에 쓰인다. */
export async function createCategory(
  _prev: CreateCategoryState,
  formData: FormData,
): Promise<CreateCategoryState> {
  await requireUser();

  const parsed = createCategorySchema.safeParse({
    name: formData.get("name") ?? "",
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      status: "error",
      field: issue.path[0] === "name" ? "name" : "form",
      message: issue.message,
    };
  }

  const { name, description } = parsed.data;

  try {
    // 이름은 unique이므로, 겹치면 아무것도 넣지 않고 빈 배열이 돌아온다.
    const inserted = await db
      .insert(categories)
      .values({ name, description })
      .onConflictDoNothing({ target: categories.name })
      .returning({ id: categories.id });

    if (inserted.length === 0) {
      return { status: "error", field: "name", message: "이미 있는 카테고리 이름입니다." };
    }
  } catch (error) {
    console.error("카테고리 추가 실패", error);
    return {
      status: "error",
      field: "form",
      message: "카테고리를 추가하지 못했습니다. 다시 시도해 주세요.",
    };
  }

  // 칩 목록이 새 카테고리를 보여 주도록 화면을 다시 그린다.
  refresh();
  return { status: "success", name };
}
