// Дані для сторінки «Аналітика». Усі запити — лише по авто поточного користувача.
import "server-only";
import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { cars, expenses, fuelRecords, serviceRecords } from "@/db/schema";
import { addMonths, calcFuelConsumption } from "./calculations";
import { getSpending } from "./data";
import { todayISO } from "./format";

export const PERIODS = [1, 3, 6, 12] as const;

export type MonthRow = { month: string; service: number; fuel: number; other: number };
export type ConsumptionPoint = { date: string; carId: number; consumption: number };

// Межі періоду: N календарних місяців, включно з поточним.
// Напр. 12 міс. при today = 15.12.2026 → з 01.01.2026 по 15.12.2026 (рівно 12 стовпчиків)
export function periodRange(today: string, months: number) {
  const from = addMonths(today.slice(0, 7) + "-01", -(months - 1));
  return { from, to: today };
}

// Список місяців "YYYY-MM" від from до to (для осі X, щоб порожні місяці теж були)
function monthsBetween(from: string, to: string) {
  const res: string[] = [];
  let [y, m] = from.slice(0, 7).split("-").map(Number);
  const [ty, tm] = to.slice(0, 7).split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    res.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return res;
}

export async function getAnalytics(userId: number, carIds: number[], from: string, to: string) {
  if (carIds.length === 0) return null;
  const byCars = inArray(cars.id, carIds);
  const month = (col: AnyPgColumn) => sql<string>`to_char(${col}, 'YYYY-MM')`;
  const inPeriod = (col: AnyPgColumn) => [gte(col, from), lte(col, to)];

  // 1. Суми по місяцях для трьох груп — GROUP BY місяць
  const [svcByMonth, fuelByMonth, expByMonth] = await Promise.all([
    db
      .select({ month: month(serviceRecords.date), sum: sql<string>`sum(${serviceRecords.cost})` })
      .from(serviceRecords)
      .innerJoin(cars, eq(cars.id, serviceRecords.carId))
      .where(and(eq(cars.userId, userId), byCars, ...inPeriod(serviceRecords.date)))
      .groupBy(month(serviceRecords.date)),
    db
      .select({ month: month(fuelRecords.date), sum: sql<string>`sum(${fuelRecords.totalCost})` })
      .from(fuelRecords)
      .innerJoin(cars, eq(cars.id, fuelRecords.carId))
      .where(and(eq(cars.userId, userId), byCars, ...inPeriod(fuelRecords.date)))
      .groupBy(month(fuelRecords.date)),
    db
      .select({ month: month(expenses.date), sum: sql<string>`sum(${expenses.amount})` })
      .from(expenses)
      .innerJoin(cars, eq(cars.id, expenses.carId))
      .where(and(eq(cars.userId, userId), byCars, ...inPeriod(expenses.date)))
      .groupBy(month(expenses.date)),
  ]);

  const monthly: MonthRow[] = monthsBetween(from, to).map((m) => ({
    month: m,
    service: Number(svcByMonth.find((r) => r.month === m)?.sum ?? 0),
    fuel: Number(fuelByMonth.find((r) => r.month === m)?.sum ?? 0),
    other: Number(expByMonth.find((r) => r.month === m)?.sum ?? 0),
  }));

  // 2. Підсумки за період (по всіх вибраних авто)
  const spendingParts = await Promise.all(carIds.map((id) => getSpending(userId, from, to, id)));
  const spending = spendingParts.reduce(
    (acc, s) => ({
      service: acc.service + s.service,
      fuel: acc.fuel + s.fuel,
      other: acc.other + s.other,
      total: acc.total + s.total,
    }),
    { service: 0, fuel: 0, other: 0, total: 0 },
  );

  // 3. Заправки до кінця періоду (потрібні і ті, що раніше: відрізок може починатися до періоду)
  const fuel = await db
    .select({
      id: fuelRecords.id,
      carId: fuelRecords.carId,
      date: fuelRecords.date,
      mileage: fuelRecords.mileage,
      liters: fuelRecords.liters,
      fullTank: fuelRecords.fullTank,
    })
    .from(fuelRecords)
    .innerJoin(cars, eq(cars.id, fuelRecords.carId))
    .where(and(eq(cars.userId, userId), byCars, lte(fuelRecords.date, to)));

  // Поточний пробіг авто — найсвіжіше відоме значення (на сьогодні)
  const carRows = await db
    .select({ id: cars.id, currentMileage: cars.currentMileage })
    .from(cars)
    .where(and(eq(cars.userId, userId), byCars));

  const service = await db
    .select({ carId: serviceRecords.carId, date: serviceRecords.date, mileage: serviceRecords.mileage })
    .from(serviceRecords)
    .innerJoin(cars, eq(cars.id, serviceRecords.carId))
    .where(and(eq(cars.userId, userId), byCars, lte(serviceRecords.date, to)));

  // Для кожного авто: витрата на відрізках і пробіг за період
  const consumption: ConsumptionPoint[] = [];
  let distance = 0;
  let segLiters = 0;
  let segKm = 0;
  let litersInPeriod = 0;

  for (const carId of carIds) {
    const carFuel = fuel
      .filter((f) => f.carId === carId)
      .map((f) => ({ ...f, liters: Number(f.liters) }));
    const { segments } = calcFuelConsumption(carFuel);
    for (const s of segments.filter((s) => s.date >= from)) {
      consumption.push({ date: s.date, carId, consumption: Math.round(s.consumption * 10) / 10 });
      segLiters += s.liters;
      segKm += s.distance;
    }
    litersInPeriod += carFuel.filter((f) => f.date >= from).reduce((s, f) => s + f.liters, 0);

    // Пробіг за період = найбільший пробіг у періоді − останній відомий пробіг до періоду
    // (якщо до періоду записів немає — найменший пробіг у періоді)
    const points = [...carFuel, ...service.filter((s) => s.carId === carId)];
    const before = points.filter((p) => p.date < from).map((p) => p.mileage);
    const inside = points.filter((p) => p.date >= from).map((p) => p.mileage);
    // Якщо період закінчується сьогодні — враховуємо і поточний пробіг авто
    // (після останньої заправки авто теж їздило)
    const current = carRows.find((c) => c.id === carId)?.currentMileage;
    if (current !== undefined && to >= todayISO() && (inside.length > 0 || before.length > 0)) inside.push(current);
    if (inside.length > 0) {
      const start = before.length > 0 ? Math.max(...before) : Math.min(...inside);
      distance += Math.max(0, Math.max(...inside) - start);
    }
  }

  consumption.sort((a, b) => a.date.localeCompare(b.date));

  return {
    monthly,
    spending,
    consumption,
    distance,
    avgConsumption: segKm > 0 ? (segLiters / segKm) * 100 : null,
    costPerKm: distance > 0 ? spending.total / distance : null,
    litersInPeriod,
  };
}
