import Link from "next/link";
import { ConsumptionLine, MonthlyBars, SpendingPie } from "@/components/Charts";
import { SERIES } from "@/lib/chart-colors";
import EmptyState from "@/components/EmptyState";
import { PERIODS, getAnalytics, periodRange } from "@/lib/analytics";
import { requireUser } from "@/lib/auth";
import { getUserCars } from "@/lib/data";
import { formatDate, formatKm, formatMoney, formatNumber, todayISO } from "@/lib/format";

export const metadata = { title: "Аналітика — АвтоЖурнал" };

const MONTHS = ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"];

export default async function AnalyticsPage({ searchParams }: PageProps<"/analytics">) {
  const sp = await searchParams;
  const user = await requireUser();
  const cars = await getUserCars(user.id);

  if (cars.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Аналітика</h1>
        <EmptyState title="Немає даних для аналізу" text="Додайте авто і кілька записів" href="/cars/new" action="Додати авто" />
      </div>
    );
  }

  // Колір авто прив'язаний до самого авто (за порядком додавання), а не до позиції у фільтрі
  const byAge = [...cars].sort((a, b) => a.id - b.id);
  const colorOf = (id: number) => SERIES[byAge.findIndex((c) => c.id === id) % SERIES.length];

  // Параметри з URL: ?car=all|<id>&period=1|3|6|12
  const period = PERIODS.find((p) => String(p) === sp.period) ?? 12;
  const selected = cars.find((c) => String(c.id) === sp.car);
  const carIds = selected ? [selected.id] : cars.map((c) => c.id);
  const carParam = selected ? String(selected.id) : "all";

  const today = todayISO();
  const { from, to } = periodRange(today, period);
  const data = (await getAnalytics(user.id, carIds, from, to))!;

  const href = (car: string, p: number) => `/analytics?car=${car}&period=${p}`;
  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${active ? "bg-brand text-white" : "bg-white text-muted shadow-sm hover:text-ink"}`;

  const pieData = [
    { name: "ТО і ремонти", value: data.spending.service },
    { name: "Пальне", value: data.spending.fuel },
    { name: "Інші витрати", value: data.spending.other },
  ];
  const months = data.monthly.length;
  const shownCars = cars.filter((c) => carIds.includes(c.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Аналітика</h1>
        <p className="text-sm text-muted">
          {formatDate(from)} — {formatDate(to)}
        </p>
      </div>

      {/* Фільтри: один рядок над графіками */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <Link href={href("all", period)} className={chip(!selected)}>
            Усі авто
          </Link>
          {cars.map((c) => (
            <Link key={c.id} href={href(String(c.id), period)} className={chip(selected?.id === c.id)}>
              {c.make} {c.model.split(" ")[0]}
            </Link>
          ))}
        </div>
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <Link key={p} href={href(carParam, p)} className={chip(period === p)}>
              {p} міс.
            </Link>
          ))}
        </div>
      </div>

      {/* Підсумкові показники */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Всього витрачено" value={formatMoney(data.spending.total)} accent />
        <Stat label="Вартість 1 км" value={data.costPerKm !== null ? `${formatNumber(data.costPerKm, 2)} грн` : "—"} hint="усі витрати / пробіг" />
        <Stat label="Пробіг за період" value={formatKm(data.distance)} />
        <Stat
          label="Середня витрата"
          value={data.avgConsumption !== null ? `${formatNumber(data.avgConsumption)} л/100 км` : "—"}
          hint={`залито ${formatNumber(data.litersInPeriod, 0)} л`}
        />
      </div>

      {data.spending.total === 0 ? (
        <EmptyState title="За цей період записів немає" text="Оберіть довший період або інше авто" />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-5">
            <section className="card min-w-0 lg:col-span-2">
              <h2 className="mb-4 font-semibold">Структура витрат</h2>
              <SpendingPie data={pieData} />
            </section>
            <section className="card min-w-0 lg:col-span-3">
              <h2 className="mb-3 font-semibold">Витрати по місяцях</h2>
              <MonthlyBars data={data.monthly} />
            </section>
          </div>

          <section className="card min-w-0">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold">Витрата пального, л/100 км</h2>
              <p className="text-xs text-muted">кожна точка — відрізок «від повного бака до повного»</p>
            </div>
            {data.consumption.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">Недостатньо заправок «до повного бака» за цей період</p>
            ) : (
              <ConsumptionLine
                data={data.consumption}
                cars={shownCars.map((c) => ({ id: c.id, name: `${c.make} ${c.model.split(" ")[0]}`, color: colorOf(c.id) }))}
                average={data.avgConsumption}
              />
            )}
          </section>

          {/* Таблиця з тими самими даними — для точних чисел і доступності */}
          <details className="card group">
            <summary className="cursor-pointer select-none font-semibold">
              Таблиця по місяцях <span className="text-sm font-normal text-muted">({months})</span>
            </summary>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="border-b border-line text-left text-muted">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Місяць</th>
                    <th className="py-2 pr-4 text-right font-medium">ТО і ремонти</th>
                    <th className="py-2 pr-4 text-right font-medium">Пальне</th>
                    <th className="py-2 pr-4 text-right font-medium">Інші</th>
                    <th className="py-2 text-right font-medium">Разом</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.monthly.map((m) => (
                    <tr key={m.month}>
                      <td className="py-2 pr-4">
                        {MONTHS[Number(m.month.slice(5, 7)) - 1]} {m.month.slice(0, 4)}
                      </td>
                      <td className="py-2 pr-4 text-right">{formatMoney(m.service)}</td>
                      <td className="py-2 pr-4 text-right">{formatMoney(m.fuel)}</td>
                      <td className="py-2 pr-4 text-right">{formatMoney(m.other)}</td>
                      <td className="py-2 text-right font-medium">{formatMoney(m.service + m.fuel + m.other)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className="card">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-lg font-semibold sm:text-xl ${accent ? "text-accent" : ""}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
