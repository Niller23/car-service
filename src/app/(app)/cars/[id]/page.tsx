import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCar } from "@/actions/cars";
import ConfirmDelete from "@/components/ConfirmDelete";
import { requireUser } from "@/lib/auth";
import { getUserCar } from "@/lib/data";
import { FUEL_TYPES, type FuelType } from "@/lib/constants";
import { formatKm } from "@/lib/format";
import ServiceTab from "@/components/tabs/ServiceTab";
import FuelTab from "@/components/tabs/FuelTab";
import ExpensesTab from "@/components/tabs/ExpensesTab";
import RemindersTab from "@/components/tabs/RemindersTab";

// Параметри з URL: беремо лише непорожній рядок; для дат — лише формат YYYY-MM-DD
// (інакше база отримала б некоректну дату і впала з помилкою)
const str = (v: string | string[] | undefined) => (typeof v === "string" && v !== "" ? v : undefined);
const dateParam = (v: string | string[] | undefined) => {
  const s = str(v);
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) ? s : undefined;
};

// Вкладки сторінки авто (вибрана вкладка зберігається в URL: ?tab=fuel)
const tabs = [
  { key: "service", label: "ТО і ремонти" },
  { key: "fuel", label: "Заправки" },
  { key: "expenses", label: "Інші витрати" },
  { key: "reminders", label: "Нагадування" },
] as const;

export default async function CarPage({ params, searchParams }: PageProps<"/cars/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  if (!car) notFound();

  const tab = tabs.find((t) => t.key === sp.tab)?.key ?? "service";

  return (
    <div className="space-y-6">
      <Link href="/cars" className="text-sm text-muted hover:text-ink">
        ← Мої авто
      </Link>

      {/* Шапка з інформацією про авто */}
      <div className="card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">
              {car.make} {car.model}
            </h1>
            <p className="text-muted">
              {car.year}
              {car.engine && ` · ${car.engine}`} · {FUEL_TYPES[car.fuelType as FuelType]}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/cars/${car.id}/edit`} className="btn-ghost">
              Редагувати
            </Link>
            <ConfirmDelete
              action={deleteCar.bind(null, car.id)}
              title="Видалити авто?"
              text="Разом з авто буде видалено всю його історію: ТО, заправки, витрати й нагадування. Цю дію не можна скасувати."
            />
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">Пробіг</dt>
            <dd className="font-medium">{formatKm(car.currentMileage)}</dd>
          </div>
          <div>
            <dt className="text-muted">Держномер</dt>
            <dd className="font-medium">{car.plate ?? "—"}</dd>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-muted">VIN</dt>
            <dd className="break-all font-mono font-medium">{car.vin ?? "—"}</dd>
          </div>
        </dl>
      </div>

      {/* Вкладки */}
      {/* На телефоні — сітка 2×2, на ширших екранах — в один рядок */}
      <div>
        <nav className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 shadow-sm sm:flex">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={`/cars/${car.id}?tab=${t.key}`}
              scroll={false}
              className={`rounded-lg px-4 py-2 text-center text-sm font-medium transition ${
                tab === t.key ? "bg-brand text-white" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Вміст вибраної вкладки */}
      {tab === "service" && (
        <ServiceTab
          userId={user.id}
          carId={car.id}
          filter={{ category: str(sp.category), from: dateParam(sp.from), to: dateParam(sp.to) }}
        />
      )}
      {tab === "fuel" && <FuelTab userId={user.id} carId={car.id} />}
      {tab === "expenses" && <ExpensesTab userId={user.id} carId={car.id} />}
      {tab === "reminders" && <RemindersTab userId={user.id} car={car} />}
    </div>
  );
}
