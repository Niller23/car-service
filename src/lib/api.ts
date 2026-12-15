// Допоміжні функції для REST API (Route Handlers у src/app/api).
import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { z } from "zod";
import { getCurrentUser } from "./auth";

// Успішна відповідь у форматі { data: ... }
export function ok(data: unknown) {
  return NextResponse.json({ data });
}

// Помилка у форматі { error: "...", details?: ... } з HTTP-кодом
export function fail(status: number, error: string, details?: unknown) {
  return NextResponse.json({ error, ...(details ? { details } : {}) }, { status });
}

// Перевірка входу для API: та сама cookie-сесія, що й на сайті.
// Повертає користувача або готову відповідь 401.
export async function apiUser() {
  const user = await getCurrentUser();
  if (!user) return { user: null, response: fail(401, "Потрібно увійти в акаунт") } as const;
  return { user, response: null } as const;
}

// Читає параметри з URL (?a=1&b=2) і перевіряє їх zod-схемою
export function parseQuery<T>(url: string, schema: ZodType<T>) {
  const params = Object.fromEntries(new URL(url).searchParams);
  const parsed = schema.safeParse(params);
  if (!parsed.success) {
    return { data: null, response: fail(400, "Некоректні параметри", z.flattenError(parsed.error).fieldErrors) } as const;
  }
  return { data: parsed.data, response: null } as const;
}

// Прибирає з авто службове поле userId перед відправкою клієнту
export function publicCar<T extends { userId: number }>(car: T): Omit<T, "userId"> {
  const copy: Partial<T> = { ...car };
  delete copy.userId;
  return copy as Omit<T, "userId">;
}

// Округлює всі числа в об'єкті до 2 знаків (16.666666 → 16.67) — для акуратних відповідей API
export function round2<T extends Record<string, number | null>>(obj: T): T {
  const res: Record<string, number | null> = {};
  for (const [k, v] of Object.entries(obj)) res[k] = v === null ? null : Math.round(v * 100) / 100;
  return res as T;
}
