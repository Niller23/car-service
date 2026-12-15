import { createCar } from "@/actions/cars";
import CarForm from "@/components/CarForm";

export const metadata = { title: "Нове авто — АвтоЖурнал" };

export default function NewCarPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Нове авто</h1>
      <CarForm action={createCar} submitLabel="Додати авто" cancelHref="/cars" />
    </div>
  );
}
