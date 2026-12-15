import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserCars } from "@/lib/data";
import { FUEL_TYPES, type FuelType } from "@/lib/constants";
import { formatKm } from "@/lib/format";
import EmptyState from "@/components/EmptyState";

export const metadata = { title: "Мої авто — АвтоЖурнал" };

export default async function CarsPage() {
  const user = await requireUser();
  const cars = await getUserCars(user.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Мої авто</h1>
        <Link href="/cars/new" className="btn-primary">
          + Додати авто
        </Link>
      </div>

      {cars.length === 0 ? (
        <EmptyState
          title="У вас ще немає авто"
          text="Додайте перше авто, щоб вести сервісну історію та облік витрат"
          href="/cars/new"
          action="Додати перше авто"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => (
            <Link key={car.id} href={`/cars/${car.id}`} className="card block transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">
                    {car.make} {car.model}
                  </h2>
                  <p className="text-sm text-muted">
                    {car.year} · {car.engine ? `${car.engine} · ` : ""}
                    {FUEL_TYPES[car.fuelType as FuelType]}
                  </p>
                </div>
                {car.plate && (
                  <span className="shrink-0 rounded-md border border-line bg-bg px-2 py-0.5 font-mono text-xs">{car.plate}</span>
                )}
              </div>
              <p className="mt-4 text-sm">
                Пробіг: <span className="font-medium">{formatKm(car.currentMileage)}</span>
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
