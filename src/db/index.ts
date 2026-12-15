// Підключення до бази Neon через HTTP-драйвер (кожен запит — окремий HTTP-виклик,
// добре підходить для serverless-функцій на Vercel).
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL не задано у змінних середовища");
}

const sql = neon(process.env.DATABASE_URL);
export const db = drizzle(sql, { schema });
