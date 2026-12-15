// Функції читання даних з бази. ВАЖЛИВО: кожна з них приймає userId
// і фільтрує записи за власником, щоб не можна було побачити чужі дані за id в URL.
import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cars } from "@/db/schema";

export type Car = typeof cars.$inferSelect;

export async function getUserCars(userId: number) {
  return db.select().from(cars).where(eq(cars.userId, userId)).orderBy(desc(cars.createdAt));
}

// Повертає авто, лише якщо воно належить цьому користувачу; інакше null
export async function getUserCar(userId: number, carId: number) {
  if (!Number.isInteger(carId)) return null;
  const [car] = await db
    .select()
    .from(cars)
    .where(and(eq(cars.id, carId), eq(cars.userId, userId)));
  return car ?? null;
}
