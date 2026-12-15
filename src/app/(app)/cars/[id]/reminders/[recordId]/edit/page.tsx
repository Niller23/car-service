import { notFound } from "next/navigation";
import { updateReminder } from "@/actions/reminders";
import ReminderForm from "@/components/ReminderForm";
import { requireUser } from "@/lib/auth";
import { getReminder, getUserCar } from "@/lib/data";

export const metadata = { title: "Редагування нагадування — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/reminders/[recordId]/edit">) {
  const { id, recordId } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  const record = await getReminder(user.id, Number(recordId));
  // Запис має існувати, належати користувачу і саме цьому авто
  if (!car || !record || record.carId !== car.id) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Редагування нагадування</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <ReminderForm
        action={updateReminder.bind(null, record.id, car.id)}
        initial={record}
        submitLabel="Зберегти зміни"
        cancelHref={`/cars/${car.id}?tab=reminders`}
      />
    </div>
  );
}
