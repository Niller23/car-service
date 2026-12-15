"use server";
// Server Actions авторизації: виконуються на сервері, форма викликає їх напряму.
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, deleteSession, hashPassword, verifyPassword } from "@/lib/auth";
import { loginSchema, registerSchema, type FormState } from "@/lib/validation";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/constants";
import { z } from "zod";

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  // 1. Перевіряємо дані форми
  // values (без пароля) повертаємо, щоб форма не очищалась при помилці
  const values = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { name, email, password } = parsed.data;

  // 2. Перевіряємо, що такого email ще немає
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) {
    return { errors: { email: ["Користувач з таким email вже існує"] }, values };
  }

  // 3. Зберігаємо користувача з хешем пароля (сам пароль у базі не зберігається)
  // Якщо дві реєстрації з одним email прийшли одночасно, перевірка вище пропустить обидві,
  // але база не дасть вставити дубль (UNIQUE) — тоді показуємо ту саму зрозумілу помилку.
  let user: { id: number };
  try {
    [user] = await db
      .insert(users)
      .values({ name, email, passwordHash: await hashPassword(password) })
      .returning({ id: users.id });
  } catch {
    return { errors: { email: ["Користувач з таким email уже існує"] }, values };
  }

  // 4. Одразу входимо і переходимо на дашборд
  await createSession(user.id);
  redirect("/dashboard");
}

async function loginWith(email: string, password: string): Promise<FormState> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  // Однакове повідомлення для «немає email» і «невірний пароль» —
  // щоб не підказувати зловмиснику, які email зареєстровані
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { message: "Невірний email або пароль" };
  }
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const result = await loginWith(parsed.data.email, parsed.data.password);
  return { ...result, values };
}

// Кнопка «Увійти як демо» — вхід у демо-акаунт з тестовими даними
export async function loginDemo(): Promise<FormState> {
  const result = await loginWith(DEMO_EMAIL, DEMO_PASSWORD);
  if (result?.message) return { message: "Демо-акаунт ще не створено (запустіть npm run db:seed)" };
  return result;
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
