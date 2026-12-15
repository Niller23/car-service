"use server";
// Server Actions для автомобілів: створення, редагування, видалення.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cars } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { carSchema, formValues, type FormState } from "@/lib/validation";
import { isDbId } from "@/lib/format";

export async function createCar(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = carSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  // userId беремо з сесії, а не з форми — користувач не може створити авто «від імені» іншого
  const [car] = await db
    .insert(cars)
    .values({ ...parsed.data, userId: user.id })
    .returning({ id: cars.id });

  revalidatePath("/cars");
  redirect(`/cars/${car.id}`);
}

// carId передається через .bind() у формі редагування
export async function updateCar(carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isDbId(carId)) return { message: "Авто не знайдено" };
  const values = formValues(formData);
  const parsed = carSchema.safeParse(values);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors, values };
  }

  // Умова WHERE з user_id: чуже авто просто не знайдеться і не зміниться
  const updated = await db
    .update(cars)
    .set(parsed.data)
    .where(and(eq(cars.id, carId), eq(cars.userId, user.id)))
    .returning({ id: cars.id });
  if (updated.length === 0) return { message: "Авто не знайдено" };

  revalidatePath("/cars");
  redirect(`/cars/${carId}`);
}

export async function deleteCar(carId: number) {
  const user = await requireUser();
  if (!isDbId(carId)) return;
  // Записи ТО, заправки, витрати й нагадування видаляться каскадно (ON DELETE CASCADE)
  await db.delete(cars).where(and(eq(cars.id, carId), eq(cars.userId, user.id)));
  revalidatePath("/cars");
  redirect("/cars");
}
