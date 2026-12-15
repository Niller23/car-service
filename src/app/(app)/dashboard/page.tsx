import Link from "next/link";
import EmptyState from "@/components/EmptyState";
import ReminderBadge from "@/components/ReminderBadge";
import { requireUser } from "@/lib/auth";
import { calcReminder } from "@/lib/calculations";
import { EXPENSE_CATEGORIES, FUEL_TYPES, type ExpenseCategory, type FuelType } from "@/lib/constants";
import { getRecentActivity, getReminders, getSpending, getUserCars } from "@/lib/data";
import { formatDate, formatKm, formatMoney, todayISO } from "@/lib/format";

export const metadata = { title: "Дашборд — АвтоЖурнал" };

const MONTHS = ["січень", "лютий", "березень", "квітень", "травень", "червень", "липень", "серпень", "вересень", "жовтень", "листопад", "грудень"];

// Перший і останній день місяця зі зсувом (0 — поточний, -1 — минулий)
function monthRange(today: string, shift: number) {
  const [y, m] = today.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1 + shift, 1));
  const end = new Date(Date.UTC(y, m + shift, 0));
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10), month: start.getUTCMonth() };
}

const activityIcon = { service: "🔧", fuel: "⛽", expense: "💳" };
const activityTab = { service: "service", fuel: "fuel", expense: "expenses" };
const order = { overdue: 0, soon: 1, ok: 2 };

export default async function DashboardPage() {
  const user = await requireUser();
  const today = todayISO();
  const cur = monthRange(today, 0);
  const prev = monthRange(today, -1);

  // Усі запити паралельно — сторінка завантажується швидше
  const [cars, spending, prevSpending, reminderRows, activity] = await Promise.all([
    getUserCars(user.id),
    getSpending(user.id, cur.from, cur.to),
    getSpending(user.id, prev.from, prev.to),
    getReminders(user.id),
    getRecentActivity(user.id, 6),
  ]);

  if (cars.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Вітаємо, {user.name}!</h1>
        <EmptyState
          title="Почнемо з вашого авто"
          text="Додайте автомобіль — і тут з'являться витрати, нагадування про ТО та останні записи"
          href="/cars/new"
          action="Додати перше авто"
        />
      </div>
    );
  }

  // Нагадування: рахуємо статус для кожного, сортуємо (спершу прострочені), беремо активні
  const reminders = reminderRows
    .filter((r) => r.reminder.isActive)
    .map(({ reminder, car }) => ({ reminder, car, calc: calcReminder(reminder, car.currentMileage, today) }))
    .sort(
      (a, b) =>
        order[a.calc.status] - order[b.calc.status] ||
        (a.calc.daysLeft ?? Infinity) - (b.calc.daysLeft ?? Infinity),
    );
  const attention = reminders.filter((r) => r.calc.status !== "ok").length;

  const parts = [
    { label: "ТО і ремонти", value: spending.service, color: "bg-brand" },
    { label: "Пальне", value: spending.fuel, color: "bg-accent" },
    { label: "Інші", value: spending.other, color: "bg-slate-400" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Вітаємо, {user.name}!</h1>
        <p className="text-sm text-muted">Сьогодні {formatDate(today)}</p>
      </div>

      {/* Верхній ряд: витрати за місяць + короткі показники */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm text-muted">Витрати за {MONTHS[cur.month]}</p>
            {/* Показуємо суму минулого місяця, а не %: поточний місяць ще не закінчився,
                тож відсоток порівнював би неповний місяць з повним */}
            <p className="text-xs text-muted">
              Минулого місяця ({MONTHS[prev.month]}): <span className="font-medium text-ink">{formatMoney(prevSpending.total)}</span>
            </p>
          </div>
          <p className="mt-1 text-3xl font-bold">{formatMoney(spending.total)}</p>

          {/* Смужка-розподіл за категоріями */}
          {spending.total > 0 && (
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-bg">
              {parts.map((p) =>
                p.value > 0 ? (
                  <div key={p.label} className={p.color} style={{ width: `${(p.value / spending.total) * 100}%` }} />
                ) : null,
              )}
            </div>
          )}
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            {parts.map((p) => (
              <div key={p.label} className="flex items-center justify-between gap-2 sm:block">
                <p className="flex items-center gap-2 text-muted">
                  <span className={`h-2.5 w-2.5 rounded-full ${p.color}`} />
                  {p.label}
                </p>
                <p className="font-medium">{formatMoney(p.value)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          <Link href="/cars" className="card transition hover:shadow-md">
            <p className="text-sm text-muted">Автомобілів</p>
            <p className="mt-1 text-3xl font-bold">{cars.length}</p>
          </Link>
          <div className="card">
            <p className="text-sm text-muted">Потребують уваги</p>
            <p className={`mt-1 text-3xl font-bold ${attention > 0 ? "text-accent" : ""}`}>{attention}</p>
            <p className="text-xs text-muted">нагадувань</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Найближчі нагадування. min-w-0 — щоб довгі назви обрізались «…», а не розтягували сітку */}
        <section className="min-w-0 space-y-3">
          <h2 className="font-semibold">Найближче ТО</h2>
          {reminders.length === 0 ? (
            <EmptyState title="Нагадувань немає" text="Додайте їх на сторінці авто, вкладка «Нагадування»" />
          ) : (
            <div className="card divide-y divide-line p-0">
              {reminders.slice(0, 5).map(({ reminder: r, car, calc }) => (
                <Link
                  key={r.id}
                  href={`/cars/${car.id}?tab=reminders`}
                  className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-bg"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.title}</p>
                    <p className="truncate text-xs text-muted">
                      {car.make} {car.model}
                      {calc.nextDate && ` · до ${formatDate(calc.nextDate)}`}
                      {calc.nextMileage !== null && ` · на ${formatKm(calc.nextMileage)}`}
                    </p>
                  </div>
                  <ReminderBadge status={calc.status} />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Останні записи */}
        <section className="min-w-0 space-y-3">
          <h2 className="font-semibold">Останні записи</h2>
          {activity.length === 0 ? (
            <EmptyState title="Записів ще немає" text="Додайте ТО, заправку чи іншу витрату на сторінці авто" />
          ) : (
            <div className="card divide-y divide-line p-0">
              {activity.map((a) => (
                <Link
                  key={`${a.type}-${a.id}`}
                  href={`/cars/${a.carId}?tab=${activityTab[a.type]}`}
                  className="flex items-center gap-3 px-5 py-3 transition hover:bg-bg"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-bg text-lg">{activityIcon[a.type]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {a.type === "expense" ? EXPENSE_CATEGORIES[a.title as ExpenseCategory] : a.title}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {formatDate(a.date)} · {a.carName}
                    </p>
                  </div>
                  <p className="whitespace-nowrap text-sm font-semibold">{formatMoney(a.amount)}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Мої авто */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Мої авто</h2>
          <Link href="/cars/new" className="text-sm font-medium text-accent hover:underline">
            + Додати
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => (
            <Link key={car.id} href={`/cars/${car.id}`} className="card block transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="font-semibold">
                {car.make} {car.model}
              </p>
              <p className="text-sm text-muted">
                {car.year} · {FUEL_TYPES[car.fuelType as FuelType]} · {formatKm(car.currentMileage)}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
