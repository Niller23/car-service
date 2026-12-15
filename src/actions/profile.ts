"use server";
// Server Actions профілю: зміна імені і пароля.
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { DEMO_EMAIL } from "@/lib/constants";
import { passwordSchema, profileSchema, type FormState } from "@/lib/validation";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = { name: String(formData.get("name") ?? "") };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  await db.update(users).set({ name: parsed.data.name }).where(eq(users.id, user.id));
  revalidatePath("/", "layout"); // ім'я показується в меню на всіх сторінках
  return { message: "ok:Ім'я збережено", values };
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  // Демо-акаунт спільний для всіх — пароль змінювати не можна, інакше інші не зможуть увійти
  if (user.email === DEMO_EMAIL) {
    return { message: "У демо-акаунті пароль змінити не можна — ним користуються всі відвідувачі" };
  }

  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  // Перевіряємо поточний пароль — щоб змінити пароль не міг той, хто випадково отримав доступ до відкритої сесії
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!(await verifyPassword(parsed.data.currentPassword, row.hash))) {
    return { errors: { currentPassword: ["Невірний поточний пароль"] } };
  }

  await db.update(users).set({ passwordHash: await hashPassword(parsed.data.newPassword) }).where(eq(users.id, user.id));
  return { message: "ok:Пароль змінено" };
}
