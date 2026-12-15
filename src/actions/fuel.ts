"use server";
// Server Actions для заправок.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { fuelRecords } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { bumpCarMileage, getUserCar, userCarIds } from "@/lib/data";
import { formValues, fuelSchema, type FormState } from "@/lib/validation";

const backTo = (carId: number) => `/cars/${carId}?tab=fuel`;

// Сума рахується на сервері (літри × ціна), а не береться з форми
function toDbValues(data: z.infer<typeof fuelSchema>) {
  return {
    ...data,
    liters: data.liters.toFixed(2),
    pricePerLiter: data.pricePerLiter.toFixed(2),
    totalCost: (data.liters * data.pricePerLiter).toFixed(2),
  };
}

export async function createFuel(carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await getUserCar(user.id, carId))) return { message: "Авто не знайдено" };

  const values = formValues(formData);
  const parsed = fuelSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  await db.insert(fuelRecords).values({ ...toDbValues(parsed.data), carId });
  await bumpCarMileage(carId, parsed.data.mileage);

  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

export async function updateFuel(id: number, carId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = fuelSchema.safeParse(values);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, values };

  const updated = await db
    .update(fuelRecords)
    .set(toDbValues(parsed.data))
    .where(and(eq(fuelRecords.id, id), inArray(fuelRecords.carId, userCarIds(user.id))))
    .returning({ id: fuelRecords.id, carId: fuelRecords.carId });
  if (updated.length === 0) return { message: "Запис не знайдено" };
  // carId беремо із запису в базі (а не з форми), щоб не можна було змінити чуже авто
  await bumpCarMileage(updated[0].carId, parsed.data.mileage);

  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}

export async function deleteFuel(id: number, carId: number) {
  const user = await requireUser();
  await db.delete(fuelRecords).where(and(eq(fuelRecords.id, id), inArray(fuelRecords.carId, userCarIds(user.id))));
  revalidatePath(`/cars/${carId}`);
  redirect(backTo(carId));
}
