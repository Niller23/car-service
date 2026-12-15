import { notFound } from "next/navigation";
import { updateExpense } from "@/actions/expenses";
import ExpenseForm from "@/components/ExpenseForm";
import { requireUser } from "@/lib/auth";
import { getExpense, getUserCar } from "@/lib/data";

export const metadata = { title: "Редагування витрати — АвтоЖурнал" };

export default async function Page({ params }: PageProps<"/cars/[id]/expenses/[recordId]/edit">) {
  const { id, recordId } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  const record = await getExpense(user.id, Number(recordId));
  // Запис має існувати, належати користувачу і саме цьому авто
  if (!car || !record || record.carId !== car.id) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Редагування витрати</h1>
        <p className="text-sm text-muted">
          {car.make} {car.model}
        </p>
      </div>
      <ExpenseForm
        action={updateExpense.bind(null, record.id, car.id)}
        initial={record}
        submitLabel="Зберегти зміни"
        cancelHref={`/cars/${car.id}?tab=expenses`}
      />
    </div>
  );
}
