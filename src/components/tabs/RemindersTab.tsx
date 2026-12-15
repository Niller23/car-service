// Вкладка «Нагадування»: картки зі статусом і кнопкою «Виконано»
import Link from "next/link";
import { deleteReminder, markReminderDone } from "@/actions/reminders";
import ConfirmDelete from "@/components/ConfirmDelete";
import EmptyState from "@/components/EmptyState";
import ReminderBadge from "@/components/ReminderBadge";
import { calcReminder } from "@/lib/calculations";
import { getReminders, type Car } from "@/lib/data";
import { formatDate, formatKm, todayISO } from "@/lib/format";

// Порядок сортування: спочатку прострочені, потім «скоро», потім ок
const order = { overdue: 0, soon: 1, ok: 2 };

export default async function RemindersTab({ userId, car }: { userId: number; car: Car }) {
  const rows = await getReminders(userId, car.id);
  const today = todayISO();
  const items = rows
    .map(({ reminder }) => ({ reminder, calc: calcReminder(reminder, car.currentMileage, today) }))
    .sort((a, b) => order[a.calc.status] - order[b.calc.status]);
  const base = `/cars/${car.id}/reminders`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Поточний пробіг: {formatKm(car.currentMileage)}</p>
        <Link href={`${base}/new`} className="btn-primary">+ Додати нагадування</Link>
      </div>

      {items.length === 0 ? (
        <EmptyState title="Нагадувань ще немає" text="Наприклад: заміна мастила кожні 10 000 км або 12 місяців" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map(({ reminder: r, calc }) => (
            <div key={r.id} className="card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{r.title}</p>
                  <p className="text-xs text-muted">
                    Кожні {[r.intervalKm && formatKm(r.intervalKm), r.intervalMonths && `${r.intervalMonths} міс.`]
                      .filter(Boolean)
                      .join(" або ")}
                  </p>
                </div>
                <ReminderBadge status={calc.status} />
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">Востаннє</dt>
                  <dd>
                    {formatDate(r.lastDoneDate)}
                    <br />
                    {formatKm(r.lastDoneMileage)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Наступне</dt>
                  <dd>
                    {calc.nextDate && (
                      <>
                        {formatDate(calc.nextDate)}{" "}
                        <span className="text-xs text-muted">
                          ({calc.daysLeft! >= 0 ? `через ${calc.daysLeft} дн.` : `${-calc.daysLeft!} дн. тому`})
                        </span>
                        <br />
                      </>
                    )}
                    {calc.nextMileage !== null && (
                      <>
                        {formatKm(calc.nextMileage)}{" "}
                        <span className="text-xs text-muted">
                          ({calc.kmLeft! >= 0 ? `залишилось ${formatKm(calc.kmLeft!)}` : `перепробіг ${formatKm(-calc.kmLeft!)}`})
                        </span>
                      </>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-line pt-3">
                <form action={markReminderDone.bind(null, r.id, car.id)}>
                  <button className="text-sm font-medium text-green-700 hover:underline">✓ Виконано сьогодні</button>
                </form>
                <Link href={`${base}/${r.id}/edit`} className="text-sm text-accent hover:underline">Змінити</Link>
                <ConfirmDelete small action={deleteReminder.bind(null, r.id, car.id)} title="Видалити нагадування?" text={r.title} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
