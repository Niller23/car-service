import { notFound } from "next/navigation";
import { updateService } from "@/actions/service";
import ServiceForm from "@/components/ServiceForm";
import { requireUser } from "@/lib/auth";
import { getServiceRecord, getUserCar } from "@/lib/data";

export const metadata = { title: "Редагування запису — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/service/[recordId]/edit">) {
  const { id, recordId } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  const record = await getServiceRecord(user.id, Number(recordId));
  // Запис має існувати, належати користувачу і саме цьому авто
  if (!car || !record || record.carId !== car.id) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Редагування запису</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <ServiceForm
        action={updateService.bind(null, record.id, car.id)}
        initial={record}
        submitLabel="Зберегти зміни"
        cancelHref={`/cars/${car.id}?tab=service`}
      />
    </div>
  );
}
