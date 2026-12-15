"use server";
// Server Actions для інших витрат (страховка, податок, мийка...).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getUserCar, userCarIds } from "@/lib/data";
import { isDbId, roundMoney } from "@/lib/format";
import { expenseSchema, formValues, type FormState } from "@/lib/validation";

const backTo = (carId: number) => `/cars/${carId}?tab=expenses`;

export async function createExpense(carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isDbId(carId)) return { message: "Авто не знайдено" };
  if (!(await getUserCar(user.id, carId))) return { message: "Авто не знайдено" };

  const values = formValues(formData);
  const parsed = expenseSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const { amount, ...rest } = parsed.data;
  await db.insert(expenses).values({ ...rest, amount: roundMoney(amount).toFixed(2), carId });

  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

export async function updateExpense(id: number, carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isDbId(id) || !isDbId(carId)) return { message: "Запис не знайдено" };
  const values = formValues(formData);
  const parsed = expenseSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const { amount, ...rest } = parsed.data;
  const updated = await db
    .update(expenses)
    .set({ ...rest, amount: roundMoney(amount).toFixed(2) })
    .where(and(eq(expenses.id, id), inArray(expenses.carId, userCarIds(user.id))))
    .returning({ id: expenses.id });
  if (updated.length === 0) return { message: "Запис не знайдено" };

  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

export async function deleteExpense(id: number, carId: number) {
  const user = await requireUser();
  if (!isDbId(id) || !isDbId(carId)) return;
  await db.delete(expenses).where(and(eq(expenses.id, id), inArray(expenses.carId, userCarIds(user.id))));
  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}
