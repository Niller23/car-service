// Вкладка «ТО і ремонти»: фільтр + таблиця (картки на телефоні)
import Link from "next/link";
import { deleteService } from "@/actions/service";
import ConfirmDelete from "@/components/ConfirmDelete";
import EmptyState from "@/components/EmptyState";
import { SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/constants";
import { getServiceRecords, type ServiceFilter } from "@/lib/data";
import { formatDate, formatKm, formatMoney } from "@/lib/format";

export default async function ServiceTab({ userId, carId, filter }: { userId: number; carId: number; filter: ServiceFilter }) {
  const records = await getServiceRecords(userId, carId, filter);
  const total = records.reduce((s, r) => s + Number(r.cost), 0);
  const isFiltered = Boolean(filter.category || filter.from || filter.to);
  const base = `/cars/${carId}/service`;

  return (
    <div className="space-y-4">
      {/* Фільтр — звичайна GET-форма: параметри потрапляють в URL, сторінка перерендерюється на сервері */}
      <form className="card grid gap-3 sm:grid-cols-4 sm:items-end">
        <input type="hidden" name="tab" value="service" />
        <div>
          <label className="label" htmlFor="category">Категорія</label>
          <select id="category" name="category" className="input" defaultValue={filter.category ?? ""}>
            <option value="">Усі</option>
            {Object.entries(SERVICE_CATEGORIES).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="from">З дати</label>
          <input id="from" name="from" type="date" className="input" defaultValue={filter.from ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="to">По дату</label>
          <input id="to" name="to" type="date" className="input" defaultValue={filter.to ?? ""} />
        </div>
        <div className="flex gap-2">
          <button className="btn-dark flex-1">Застосувати</button>
          {isFiltered && (
            <Link href={`/cars/${carId}?tab=service`} className="btn-ghost">Скинути</Link>
          )}
        </div>
      </form>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Записів: {records.length} · Сума: <span className="font-medium text-ink">{formatMoney(total)}</span>
        </p>
        <div className="flex gap-2">
          {records.length > 0 && (
            // Звичайне посилання (не Link): браузер має завантажити файл, а не перейти на сторінку
            <a href={`/api/cars/${carId}/service.csv`} className="btn-ghost" download>
              CSV
            </a>
          )}
          <Link href={`${base}/new`} className="btn-primary">+ Додати запис</Link>
        </div>
      </div>

      {records.length === 0 ? (
        <EmptyState
          title={isFiltered ? "Нічого не знайдено" : "Сервісна історія порожня"}
          text={isFiltered ? "Спробуйте змінити фільтр" : "Додайте перше ТО або ремонт"}
        />
      ) : (
        <>
          {/* Таблиця — на широких екранах */}
          <div className="card hidden overflow-x-auto p-0 lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Дата</th>
                  <th className="px-4 py-3 font-medium">Пробіг</th>
                  <th className="px-4 py-3 font-medium">Категорія</th>
                  <th className="px-4 py-3 font-medium">Роботи</th>
                  <th className="px-4 py-3 font-medium">СТО</th>
                  <th className="px-4 py-3 text-right font-medium">Вартість</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {records.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatKm(r.mileage)}</td>
                    <td className="px-4 py-3">{SERVICE_CATEGORIES[r.category as ServiceCategory]}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{r.title}</p>
                      {r.description && <p className="mt-0.5 text-xs text-muted">{r.description}</p>}
                    </td>
                    <td className="px-4 py-3 text-muted">{r.serviceStation ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{formatMoney(r.cost)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link href={`${base}/${r.id}/edit`} className="mr-3 text-sm text-accent hover:underline">Змінити</Link>
                      <ConfirmDelete small action={deleteService.bind(null, r.id, carId)} title="Видалити запис?" text={r.title} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Картки — на телефоні */}
          <div className="space-y-3 lg:hidden">
            {records.map((r) => (
              <div key={r.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{r.title}</p>
                    <p className="text-xs text-muted">
                      {formatDate(r.date)} · {formatKm(r.mileage)} · {SERVICE_CATEGORIES[r.category as ServiceCategory]}
                    </p>
                  </div>
                  <p className="whitespace-nowrap font-semibold">{formatMoney(r.cost)}</p>
                </div>
                {r.description && <p className="mt-2 text-sm text-muted">{r.description}</p>}
                {r.serviceStation && <p className="mt-1 text-xs text-muted">СТО: {r.serviceStation}</p>}
                <div className="mt-3 flex gap-4 border-t border-line pt-3">
                  <Link href={`${base}/${r.id}/edit`} className="text-sm text-accent">Змінити</Link>
                  <ConfirmDelete small action={deleteService.bind(null, r.id, carId)} title="Видалити запис?" text={r.title} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
