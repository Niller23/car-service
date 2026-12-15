"use server";
// Server Actions для сервісної історії (ТО і ремонти).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { serviceRecords } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { bumpCarMileage, getUserCar, userCarIds } from "@/lib/data";
import { isDbId, roundMoney } from "@/lib/format";
import { formValues, serviceSchema, type FormState } from "@/lib/validation";

const backTo = (carId: number) => `/cars/${carId}?tab=service`;

export async function createService(carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isDbId(carId)) return { message: "Авто не знайдено" };
  // Перевіряємо, що авто належить користувачу
  if (!(await getUserCar(user.id, carId))) return { message: "Авто не знайдено" };

  const values = formValues(formData);
  const parsed = serviceSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const { cost, ...rest } = parsed.data;
  await db.insert(serviceRecords).values({ ...rest, cost: roundMoney(cost).toFixed(2), carId });
  await bumpCarMileage(carId, rest.mileage);

  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

export async function updateService(id: number, carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isDbId(id) || !isDbId(carId)) return { message: "Запис не знайдено" };
  const values = formValues(formData);
  const parsed = serviceSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const { cost, ...rest } = parsed.data;
  // Оновлюємо, лише якщо запис належить одному з авто користувача
  const updated = await db
    .update(serviceRecords)
    .set({ ...rest, cost: roundMoney(cost).toFixed(2) })
    .where(and(eq(serviceRecords.id, id), inArray(serviceRecords.carId, userCarIds(user.id))))
    .returning({ id: serviceRecords.id, carId: serviceRecords.carId });
  if (updated.length === 0) return { message: "Запис не знайдено" };
  // carId беремо із запису в базі (а не з форми), щоб не можна було змінити чуже авто
  await bumpCarMileage(updated[0].carId, rest.mileage);

  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

export async function deleteService(id: number, carId: number) {
  const user = await requireUser();
  if (!isDbId(id) || !isDbId(carId)) return;
  await db
    .delete(serviceRecords)
    .where(and(eq(serviceRecords.id, id), inArray(serviceRecords.carId, userCarIds(user.id))));
  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}
