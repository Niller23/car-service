import Link from "next/link";
import Calculators, { type CarHint } from "@/components/Calculators";
import { getAnalytics, periodRange } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { calcFuelConsumption, calcOwnership } from "@/lib/calculations";
import { getFuelRecords, getUserCars } from "@/lib/data";
import { formatKm, formatMoney, formatNumber, todayISO } from "@/lib/format";

export const metadata = { title: "Калькулятори — АвтоЖурнал" };

const PERIODS = [6, 12] as const;

export default async function CalculatorsPage({ searchParams }: PageProps<"/calculators">) {
  const sp = await searchParams;
  const user = await requireUser();
  const cars = await getUserCars(user.id);

  // Для підстановки в калькулятори: середня витрата і остання ціна пального кожного авто
  const hints: CarHint[] = await Promise.all(
    cars.map(async (c) => {
      const fuel = await getFuelRecords(user.id, c.id); // відсортовано від новіших
      const { average } = calcFuelConsumption(
        fuel.map((f) => ({ id: f.id, date: f.date, mileage: f.mileage, liters: Number(f.liters), fullTank: f.fullTank })),
      );
      return {
        id: c.id,
        name: `${c.make} ${c.model.split(" ")[0]}`,
        consumption: average !== null ? Math.round(average * 10) / 10 : null,
        price: fuel[0] ? Number(fuel[0].pricePerLiter) : null,
      };
    }),
  );

  // Вартість володіння — за реальними даними вибраного авто
  const selected = cars.find((c) => String(c.id) === sp.car) ?? cars[0];
  const months = PERIODS.find((p) => String(p) === sp.period) ?? 12;
  let ownership = null;
  let analytics = null;
  if (selected) {
    const { from, to } = periodRange(todayISO(), months);
    analytics = await getAnalytics(user.id, [selected.id], from, to);
    if (analytics) ownership = calcOwnership(analytics.spending.total, months, analytics.distance);
  }

  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${active ? "bg-brand text-white" : "bg-white text-muted shadow-sm hover:text-ink"}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Калькулятори</h1>
        <p className="text-sm text-muted">Швидкі розрахунки для поїздок і витрат. Ці ж формули доступні через API: /api/calc/…</p>
      </div>

      <Calculators cars={hints} />

      {/* Вартість володіння */}
      <section className="card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-semibold">💰 Вартість володіння</h2>
            <p className="text-xs text-muted">За реальними записами: ТО, пальне та інші витрати за останні {months} міс.</p>
          </div>
          <div className="flex gap-2">
            {PERIODS.map((p) => (
              <Link key={p} href={`/calculators?car=${selected?.id ?? ""}&period=${p}`} className={chip(months === p)} scroll={false}>
                {p} міс.
              </Link>
            ))}
          </div>
        </div>

        {!selected ? (
          <p className="mt-4 text-sm text-muted">
            Додайте авто і записи витрат, щоб порахувати вартість володіння.{" "}
            <Link href="/cars/new" className="text-accent hover:underline">Додати авто</Link>
          </p>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              {cars.map((c) => (
                <Link key={c.id} href={`/calculators?car=${c.id}&period=${months}`} className={chip(c.id === selected.id)} scroll={false}>
                  {c.make} {c.model.split(" ")[0]}
                </Link>
              ))}
            </div>
            {ownership && analytics && analytics.spending.total > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Big label="На місяць" value={formatMoney(ownership.perMonth)} accent />
                <Big label="На рік" value={formatMoney(ownership.perYear)} />
                <Big label="На день" value={formatMoney(ownership.perDay)} />
                <Big label="1 км пробігу" value={ownership.perKm !== null ? `${formatNumber(ownership.perKm, 2)} грн` : "—"} />
                <p className="col-span-2 text-xs text-muted lg:col-span-4">
                  За {months} міс. витрачено {formatMoney(analytics.spending.total)} (ТО {formatMoney(analytics.spending.service)}, пальне{" "}
                  {formatMoney(analytics.spending.fuel)}, інші {formatMoney(analytics.spending.other)}), пробіг {formatKm(analytics.distance)}.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">За цей період записів витрат немає.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Big({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-xl bg-bg p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-lg font-semibold sm:text-xl ${accent ? "text-accent" : ""}`}>{value}</p>
    </div>
  );
}
