"use client";
// Форма авто — одна для створення і редагування.
import Link from "next/link";
import { useActionState } from "react";
import { FUEL_TYPES } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import FormField from "./FormField";

type CarValues = {
  make: string;
  model: string;
  year: number | string;
  engine: string | null;
  fuelType: string;
  plate: string | null;
  vin: string | null;
  currentMileage: number | string;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial?: CarValues;
  submitLabel: string;
  cancelHref: string;
};

export default function CarForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // Якщо була помилка — показуємо те, що користувач ввів; інакше — початкові значення
  const v = (name: keyof CarValues) => state?.values?.[name] ?? String(initial?.[name] ?? "");
  const e = state?.errors;

  return (
    <form action={formAction} className="card grid gap-4 sm:grid-cols-2" noValidate>
      <FormField label="Марка *" name="make" errors={e}>
        <input id="make" name="make" className="input" defaultValue={v("make")} placeholder="Mercedes-Benz" />
      </FormField>
      <FormField label="Модель *" name="model" errors={e}>
        <input id="model" name="model" className="input" defaultValue={v("model")} placeholder="E270 CDI" />
      </FormField>
      <FormField label="Рік випуску *" name="year" errors={e}>
        <input id="year" name="year" type="number" inputMode="numeric" className="input" defaultValue={v("year")} />
      </FormField>
      <FormField label="Двигун" name="engine" errors={e}>
        <input id="engine" name="engine" className="input" defaultValue={v("engine")} placeholder="2.7 CDI" />
      </FormField>
      <FormField label="Тип пального *" name="fuelType" errors={e}>
        <select id="fuelType" name="fuelType" className="input" defaultValue={v("fuelType") || "petrol"}>
          {Object.entries(FUEL_TYPES).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Поточний пробіг, км *" name="currentMileage" errors={e}>
        <input
          id="currentMileage"
          name="currentMileage"
          type="number"
          inputMode="numeric"
          className="input"
          defaultValue={v("currentMileage")}
        />
      </FormField>
      <FormField label="Держномер" name="plate" errors={e}>
        <input id="plate" name="plate" className="input uppercase" defaultValue={v("plate")} placeholder="BC 1234 AA" />
      </FormField>
      <FormField label="VIN" name="vin" errors={e} hint="17 символів, необов'язково">
        <input id="vin" name="vin" className="input uppercase" defaultValue={v("vin")} maxLength={17} />
      </FormField>

      {state?.message && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{state.message}</p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className="btn-ghost">
          Скасувати
        </Link>
        <button className="btn-primary" disabled={pending}>
          {pending ? "Зберігаємо…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
