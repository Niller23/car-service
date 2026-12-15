import { notFound } from "next/navigation";
import { createService } from "@/actions/service";
import ServiceForm from "@/components/ServiceForm";
import { requireUser } from "@/lib/auth";
import { getUserCar } from "@/lib/data";
import { todayISO } from "@/lib/format";

export const metadata = { title: "Новий запис ТО / ремонту — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/service/new">) {
  const { id } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  if (!car) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Новий запис ТО / ремонту</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <ServiceForm
        action={createService.bind(null, car.id)}
        initial={{ date: todayISO(), mileage: car.currentMileage }}
        submitLabel="Додати запис"
        cancelHref={`/cars/${car.id}?tab=service`}
      />
    </div>
  );
}
