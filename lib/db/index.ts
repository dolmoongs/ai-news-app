import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL 환경변수가 설정되지 않았습니다.");
}

// neon-http는 쿼리마다 HTTP 요청을 보내므로 연결을 유지하지 않는다(서버리스에 맞음).
export const db = drizzle({ client: neon(databaseUrl), schema });
