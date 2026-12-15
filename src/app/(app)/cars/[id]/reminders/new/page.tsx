import { notFound } from "next/navigation";
import { createReminder } from "@/actions/reminders";
import ReminderForm from "@/components/ReminderForm";
import { requireUser } from "@/lib/auth";
import { getUserCar } from "@/lib/data";
import { todayISO } from "@/lib/format";

export const metadata = { title: "Нове нагадування — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/reminders/new">) {
  const { id } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  if (!car) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Нове нагадування</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <ReminderForm
        action={createReminder.bind(null, car.id)}
        initial={{ lastDoneDate: todayISO(), lastDoneMileage: car.currentMileage }}
        submitLabel="Додати нагадування"
        cancelHref={`/cars/${car.id}?tab=reminders`}
      />
    </div>
  );
}
