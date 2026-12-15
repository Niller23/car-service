// GET /api/cars/:id — авто з усіма записами і розрахунками
import { apiUser, fail, ok, publicCar } from "@/lib/api";
import { calcFuelConsumption, calcReminder } from "@/lib/calculations";
import { getExpenses, getFuelRecords, getReminders, getServiceRecords, getUserCar } from "@/lib/data";
import { todayISO } from "@/lib/format";

export async function GET(_req: Request, ctx: RouteContext<"/api/cars/[id]">) {
  const { user, response } = await apiUser();
  if (!user) return response;

  const { id } = await ctx.params;
  const car = await getUserCar(user.id, Number(id));
  // Чуже або неіснуюче авто — 404 (не підтверджуємо, що такий id існує)
  if (!car) return fail(404, "Авто не знайдено");

  const [service, fuel, expenses, reminders] = await Promise.all([
    getServiceRecords(user.id, car.id),
    getFuelRecords(user.id, car.id),
    getExpenses(user.id, car.id),
    getReminders(user.id, car.id),
  ]);

  const { average, segments } = calcFuelConsumption(
    fuel.map((f) => ({ id: f.id, date: f.date, mileage: f.mileage, liters: Number(f.liters), fullTank: f.fullTank })),
  );
  const today = todayISO();

  return ok({
    car: publicCar(car),
    fuelConsumption: {
      average: average !== null ? Math.round(average * 100) / 100 : null,
      unit: "л/100 км",
      segments,
    },
    serviceRecords: service,
    fuelRecords: fuel,
    expenses,
    reminders: reminders.map(({ reminder }) => ({ ...reminder, ...calcReminder(reminder, car.currentMileage, today) })),
  });
}
