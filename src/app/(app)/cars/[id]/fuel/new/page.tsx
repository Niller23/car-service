import { notFound } from "next/navigation";
import { createFuel } from "@/actions/fuel";
import FuelForm from "@/components/FuelForm";
import { requireUser } from "@/lib/auth";
import { getUserCar } from "@/lib/data";
import { todayISO } from "@/lib/format";

export const metadata = { title: "Нова заправка — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/fuel/new">) {
  const { id } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  if (!car) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Нова заправка</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <FuelForm
        action={createFuel.bind(null, car.id)}
        initial={{ date: todayISO(), mileage: car.currentMileage, fullTank: true }}
        submitLabel="Додати заправку"
        cancelHref={`/cars/${car.id}?tab=fuel`}
      />
    </div>
  );
}
