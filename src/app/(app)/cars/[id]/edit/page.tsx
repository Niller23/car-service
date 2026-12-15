import { notFound } from "next/navigation";
import { updateCar } from "@/actions/cars";
import CarForm from "@/components/CarForm";
import { requireUser } from "@/lib/auth";
import { getUserCar } from "@/lib/data";

export const metadata = { title: "Редагування авто — АвтоЖурнал" };

export default async function EditCarPage({ params }: PageProps<"/cars/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser();
  const car = await getUserCar(user.id, Number(id));
  if (!car) notFound(); // чуже або неіснуюче авто — сторінка 404

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Редагування авто</h1>
      <CarForm
        action={updateCar.bind(null, car.id)}
        initial={car}
        submitLabel="Зберегти зміни"
        cancelHref={`/cars/${car.id}`}
      />
    </div>
  );
}
