import { relations } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const articleSources = ["techcrunch", "theverge"] as const;
export type ArticleSource = (typeof articleSources)[number];

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  // Claude가 분류할 때 참고하는 설명(선택)
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    // enum은 TS 타입 검사용이고 DB 제약은 만들지 않는다.
    source: varchar("source", { length: 20, enum: articleSources }).notNull(),
    // 원문 URL. 중복 기사를 판단하는 기준이다.
    url: text("url").notNull().unique(),
    originalTitle: text("original_title"),
    // 원문 기사 작성자. RSS에 없으면 null이다.
    author: text("author"),
    imageUrl: text("image_url"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    titleKo: text("title_ko").notNull(),
    // 한국어 3줄 요약. 줄바꿈으로 구분한다.
    summaryKo: text("summary_ko").notNull(),
    // null이면 '미분류'. 카테고리를 지우면 자동으로 null이 된다.
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    // Claude 번역·요약·분류를 마친 시각. null이면 다음 가져오기 때 다시 처리한다.
    aiProcessedAt: timestamp("ai_processed_at", { withTimezone: true }),
    notionPageId: text("notion_page_id"),
    notionSavedAt: timestamp("notion_saved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("articles_published_at_idx").on(t.publishedAt),
    index("articles_category_id_idx").on(t.categoryId),
  ],
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  articles: many(articles),
}));

export const articlesRelations = relations(articles, ({ one }) => ({
  category: one(categories, {
    fields: [articles.categoryId],
    references: [categories.id],
  }),
}));

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
