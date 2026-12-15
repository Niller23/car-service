// Вкладка «Заправки»: середня витрата л/100 км + список заправок
import Link from "next/link";
import { deleteFuel } from "@/actions/fuel";
import ConfirmDelete from "@/components/ConfirmDelete";
import EmptyState from "@/components/EmptyState";
import { calcFuelConsumption } from "@/lib/calculations";
import { getFuelRecords } from "@/lib/data";
import { formatDate, formatKm, formatMoney, formatNumber } from "@/lib/format";

export default async function FuelTab({ userId, carId }: { userId: number; carId: number }) {
  const records = await getFuelRecords(userId, carId);
  const { segments, average } = calcFuelConsumption(
    records.map((r) => ({ id: r.id, date: r.date, mileage: r.mileage, liters: Number(r.liters), fullTank: r.fullTank })),
  );
  // Витрата на відрізку показується біля тієї повної заправки, якою він закінчується
  const consumptionById = new Map(segments.map((s) => [s.toId, s.consumption]));

  const totalLiters = records.reduce((s, r) => s + Number(r.liters), 0);
  const totalCost = records.reduce((s, r) => s + Number(r.totalCost), 0);
  const base = `/cars/${carId}/fuel`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card">
          <p className="text-xs text-muted">Середня витрата</p>
          <p className="mt-1 text-lg font-semibold sm:text-xl text-accent">{average ? `${formatNumber(average)} л/100 км` : "—"}</p>
        </div>
        <div className="card">
          <p className="text-xs text-muted">Заправок</p>
          <p className="mt-1 text-lg font-semibold sm:text-xl">{records.length}</p>
        </div>
        <div className="card">
          <p className="text-xs text-muted">Залито всього</p>
          <p className="mt-1 text-lg font-semibold sm:text-xl">{formatNumber(totalLiters)} л</p>
        </div>
        <div className="card">
          <p className="text-xs text-muted">Витрачено на пальне</p>
          <p className="mt-1 text-lg font-semibold sm:text-xl">{formatMoney(totalCost)}</p>
        </div>
      </div>
      {records.length > 0 && !average && (
        <p className="text-xs text-muted">Для розрахунку витрати потрібні щонайменше дві заправки «до повного бака».</p>
      )}

      <div className="flex justify-end">
        <Link href={`${base}/new`} className="btn-primary">+ Додати заправку</Link>
      </div>

      {records.length === 0 ? (
        <EmptyState title="Заправок ще немає" text="Додайте першу заправку — і ми порахуємо витрату пального" />
      ) : (
        <>
          <div className="card hidden overflow-x-auto p-0 lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Дата</th>
                  <th className="px-4 py-3 font-medium">Пробіг</th>
                  <th className="px-4 py-3 text-right font-medium">Літри</th>
                  <th className="px-4 py-3 text-right font-medium">Ціна/л</th>
                  <th className="px-4 py-3 text-right font-medium">Сума</th>
                  <th className="px-4 py-3 font-medium">Бак</th>
                  <th className="px-4 py-3 text-right font-medium">л/100 км</th>
                  <th className="px-4 py-3 font-medium">АЗС</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {records.map((r) => {
                  const c = consumptionById.get(r.id);
                  return (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap px-4 py-3">{formatDate(r.date)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatKm(r.mileage)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(r.liters, 2)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(r.pricePerLiter, 2)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{formatMoney(r.totalCost)}</td>
                      <td className="px-4 py-3">{r.fullTank ? "повний" : <span className="text-muted">неповний</span>}</td>
                      <td className="px-4 py-3 text-right font-medium">{c ? formatNumber(c) : "—"}</td>
                      <td className="px-4 py-3 text-muted">{r.station ?? "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link href={`${base}/${r.id}/edit`} className="mr-3 text-sm text-accent hover:underline">Змінити</Link>
                        <ConfirmDelete small action={deleteFuel.bind(null, r.id, carId)} title="Видалити заправку?" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:hidden">
            {records.map((r) => {
              const c = consumptionById.get(r.id);
              return (
                <div key={r.id} className="card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {formatNumber(r.liters, 2)} л × {formatNumber(r.pricePerLiter, 2)}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDate(r.date)} · {formatKm(r.mileage)} · {r.fullTank ? "повний бак" : "неповний"}
                      </p>
                    </div>
                    <p className="whitespace-nowrap font-semibold">{formatMoney(r.totalCost)}</p>
                  </div>
                  {(c || r.station) && (
                    <p className="mt-2 text-xs text-muted">
                      {c && <span className="font-medium text-ink">{formatNumber(c)} л/100 км</span>}
                      {c && r.station && " · "}
                      {r.station}
                    </p>
                  )}
                  <div className="mt-3 flex gap-4 border-t border-line pt-3">
                    <Link href={`${base}/${r.id}/edit`} className="text-sm text-accent">Змінити</Link>
                    <ConfirmDelete small action={deleteFuel.bind(null, r.id, carId)} title="Видалити заправку?" />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
