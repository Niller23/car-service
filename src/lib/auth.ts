// Авторизація на сервері: хешування паролів, створення/видалення сесії, поточний користувач.
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { SESSION_COOKIE, SESSION_DAYS, encrypt, decrypt } from "./session";

// bcrypt сам додає випадкову «сіль» і навмисно працює повільно (10 раундів),
// щоб підбір паролів перебором був дуже довгим.
export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

// Записує JWT у cookie. httpOnly — JavaScript у браузері не може прочитати cookie (захист від XSS).
export async function createSession(userId: number) {
  const token = await encrypt({ userId });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function deleteSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// Повертає поточного користувача або null. cache() — щоб у межах одного запиту
// не ходити в базу кілька разів.
export const getCurrentUser = cache(async () => {
  const store = await cookies();
  const session = await decrypt(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;

  const [user] = await db
    .select({ id: users.id, email: users.email, name: users.name })
    .from(users)
    .where(eq(users.id, session.userId));
  return user ?? null;
});

// Для захищених сторінок і server actions: якщо не увійшов — перекидає на /login
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
