// Функції читання даних з бази. ВАЖЛИВО: кожна з них приймає userId
// і фільтрує записи за власником (через join з таблицею cars),
// щоб не можна було побачити чужі дані, підставивши інший id в URL.
import "server-only";
import { and, asc, desc, eq, gte, lt, lte, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { cars, expenses, fuelRecords, reminders, serviceRecords } from "@/db/schema";

export type Car = typeof cars.$inferSelect;

// Підзапит «id усіх авто користувача» — використовується в actions для update/delete:
// WHERE car_id IN (SELECT id FROM cars WHERE user_id = ...)
export function userCarIds(userId: number) {
  return db.select({ id: cars.id }).from(cars).where(eq(cars.userId, userId));
}

// ---------- Авто ----------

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

// Якщо в новому записі пробіг більший за поточний пробіг авто — оновлюємо його.
// Так пробіг авто «підтягується» автоматично, коли додаємо ТО чи заправку.
export async function bumpCarMileage(carId: number, mileage: number) {
  await db
    .update(cars)
    .set({ currentMileage: mileage })
    .where(and(eq(cars.id, carId), lt(cars.currentMileage, mileage)));
}

// ---------- Сервісна історія ----------

export type ServiceFilter = { category?: string; from?: string; to?: string };

export async function getServiceRecords(userId: number, carId: number, filter: ServiceFilter = {}) {
  const conditions: SQL[] = [eq(cars.userId, userId), eq(serviceRecords.carId, carId)];
  if (filter.category) conditions.push(eq(serviceRecords.category, filter.category));
  if (filter.from) conditions.push(gte(serviceRecords.date, filter.from));
  if (filter.to) conditions.push(lte(serviceRecords.date, filter.to));

  const rows = await db
    .select({ record: serviceRecords })
    .from(serviceRecords)
    .innerJoin(cars, eq(cars.id, serviceRecords.carId))
    .where(and(...conditions))
    .orderBy(desc(serviceRecords.date), desc(serviceRecords.mileage));
  return rows.map((r) => r.record);
}

export async function getServiceRecord(userId: number, id: number) {
  if (!Number.isInteger(id)) return null;
  const [row] = await db
    .select({ record: serviceRecords })
    .from(serviceRecords)
    .innerJoin(cars, eq(cars.id, serviceRecords.carId))
    .where(and(eq(serviceRecords.id, id), eq(cars.userId, userId)));
  return row?.record ?? null;
}

// ---------- Заправки ----------

export async function getFuelRecords(userId: number, carId: number) {
  const rows = await db
    .select({ record: fuelRecords })
    .from(fuelRecords)
    .innerJoin(cars, eq(cars.id, fuelRecords.carId))
    .where(and(eq(cars.userId, userId), eq(fuelRecords.carId, carId)))
    .orderBy(desc(fuelRecords.date), desc(fuelRecords.mileage));
  return rows.map((r) => r.record);
}

export async function getFuelRecord(userId: number, id: number) {
  if (!Number.isInteger(id)) return null;
  const [row] = await db
    .select({ record: fuelRecords })
    .from(fuelRecords)
    .innerJoin(cars, eq(cars.id, fuelRecords.carId))
    .where(and(eq(fuelRecords.id, id), eq(cars.userId, userId)));
  return row?.record ?? null;
}

// ---------- Інші витрати ----------

export async function getExpenses(userId: number, carId: number) {
  const rows = await db
    .select({ record: expenses })
    .from(expenses)
    .innerJoin(cars, eq(cars.id, expenses.carId))
    .where(and(eq(cars.userId, userId), eq(expenses.carId, carId)))
    .orderBy(desc(expenses.date), desc(expenses.id));
  return rows.map((r) => r.record);
}

export async function getExpense(userId: number, id: number) {
  if (!Number.isInteger(id)) return null;
  const [row] = await db
    .select({ record: expenses })
    .from(expenses)
    .innerJoin(cars, eq(cars.id, expenses.carId))
    .where(and(eq(expenses.id, id), eq(cars.userId, userId)));
  return row?.record ?? null;
}

// ---------- Нагадування ----------

// carId необов'язковий: без нього — нагадування по всіх авто користувача (для дашборду)
export async function getReminders(userId: number, carId?: number) {
  const conditions: SQL[] = [eq(cars.userId, userId)];
  if (carId !== undefined) conditions.push(eq(reminders.carId, carId));
  const rows = await db
    .select({ reminder: reminders, car: cars })
    .from(reminders)
    .innerJoin(cars, eq(cars.id, reminders.carId))
    .where(and(...conditions))
    .orderBy(asc(reminders.title));
  return rows;
}

export async function getReminder(userId: number, id: number) {
  if (!Number.isInteger(id)) return null;
  const [row] = await db
    .select({ reminder: reminders })
    .from(reminders)
    .innerJoin(cars, eq(cars.id, reminders.carId))
    .where(and(eq(reminders.id, id), eq(cars.userId, userId)));
  return row?.reminder ?? null;
}
