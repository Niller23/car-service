"use server";
// Server Actions для нагадувань про ТО.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { reminders } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getUserCar, userCarIds } from "@/lib/data";
import { isDbId, todayISO } from "@/lib/format";
import { formValues, reminderSchema, type FormState } from "@/lib/validation";

const backTo = (carId: number) => `/cars/${carId}?tab=reminders`;

export async function createReminder(carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isDbId(carId)) return { message: "Авто не знайдено" };
  if (!(await getUserCar(user.id, carId))) return { message: "Авто не знайдено" };

  const values = formValues(formData);
  const parsed = reminderSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  await db.insert(reminders).values({ ...parsed.data, carId });
  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

export async function updateReminder(id: number, carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isDbId(id) || !isDbId(carId)) return { message: "Запис не знайдено" };
  const values = formValues(formData);
  const parsed = reminderSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const updated = await db
    .update(reminders)
    .set(parsed.data)
    .where(and(eq(reminders.id, id), inArray(reminders.carId, userCarIds(user.id))))
    .returning({ id: reminders.id });
  if (updated.length === 0) return { message: "Нагадування не знайдено" };

  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

// Кнопка «Виконано»: останнє виконання = сьогодні і поточний пробіг авто.
// Після цього «наступне ТО» автоматично зсувається на інтервал уперед.
export async function markReminderDone(id: number, carId: number) {
  const user = await requireUser();
  if (!isDbId(id) || !isDbId(carId)) return;
  const car = await getUserCar(user.id, carId);
  if (!car) return;
  await db
    .update(reminders)
    .set({ lastDoneMileage: car.currentMileage, lastDoneDate: todayISO() })
    .where(and(eq(reminders.id, id), eq(reminders.carId, car.id)));
  revalidatePath(`/cars/${carId}`);
  revalidatePath("/dashboard");
}

export async function deleteReminder(id: number, carId: number) {
  const user = await requireUser();
  if (!isDbId(id) || !isDbId(carId)) return;
  await db.delete(reminders).where(and(eq(reminders.id, id), inArray(reminders.carId, userCarIds(user.id))));
  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}
