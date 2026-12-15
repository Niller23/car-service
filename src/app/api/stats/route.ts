// GET /api/stats?car=all|:id&period=1|3|6|12 — статистика витрат і вартість володіння
import { z } from "zod";
import { apiUser, fail, ok, parseQuery, round2 } from "@/lib/api";
import { getAnalytics, periodRange } from "@/lib/analytics";
import { calcOwnership } from "@/lib/calculations";
import { getUserCars } from "@/lib/data";
import { todayISO } from "@/lib/format";

const schema = z.object({
  car: z.string().default("all"),
  period: z.enum(["1", "3", "6", "12"], { error: "period: 1, 3, 6 або 12" }).default("12"),
});

export async function GET(req: Request) {
  const { user, response } = await apiUser();
  if (!user) return response;
  const q = parseQuery(req.url, schema);
  if (!q.data) return q.response;

  const cars = await getUserCars(user.id);
  let carIds = cars.map((c) => c.id);
  if (q.data.car !== "all") {
    const car = cars.find((c) => String(c.id) === q.data.car);
    if (!car) return fail(404, "Авто не знайдено");
    carIds = [car.id];
  }
  if (carIds.length === 0) return ok(null);

  const months = Number(q.data.period);
  const { from, to } = periodRange(todayISO(), months);
  const a = (await getAnalytics(user.id, carIds, from, to))!;

  return ok({
    period: { from, to, months },
    cars: carIds,
    spending: a.spending,
    distanceKm: a.distance,
    averageConsumption: a.avgConsumption !== null ? Math.round(a.avgConsumption * 100) / 100 : null,
    litersFueled: a.litersInPeriod,
    ownership: round2(calcOwnership(a.spending.total, months, a.distance)),
    monthly: a.monthly,
  });
}
