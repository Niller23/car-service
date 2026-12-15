import { notFound } from "next/navigation";
import { updateFuel } from "@/actions/fuel";
import FuelForm from "@/components/FuelForm";
import { requireUser } from "@/lib/auth";
import { getFuelRecord, getUserCar } from "@/lib/data";

export const metadata = { title: "Редагування заправки — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/fuel/[recordId]/edit">) {
  const { id, recordId } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  const record = await getFuelRecord(user.id, Number(recordId));
  // Запис має існувати, належати користувачу і саме цьому авто
  if (!car || !record || record.carId !== car.id) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Редагування заправки</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <FuelForm
        action={updateFuel.bind(null, record.id, car.id)}
        initial={record}
        submitLabel="Зберегти зміни"
        cancelHref={`/cars/${car.id}?tab=fuel`}
      />
    </div>
  );
}
