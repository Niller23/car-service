"use client";
// Форма заправки. Сума показується одразу під час введення (літри × ціна),
// але в базу її все одно рахує сервер.
import { useActionState, useState } from "react";
import { formatMoney } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import FormActions from "./FormActions";
import FormField from "./FormField";

type Values = {
  date: string;
  mileage: number | string;
  liters: string | number;
  pricePerLiter: string | number;
  fullTank: boolean;
  station: string | null;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: Partial<Values>;
  submitLabel: string;
  cancelHref: string;
};

export default function FuelForm({ action, initial, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const v = (name: keyof Values) => state?.values?.[name] ?? String(initial[name] ?? "");
  const e = state?.errors;

  const [liters, setLiters] = useState(v("liters"));
  const [price, setPrice] = useState(v("pricePerLiter"));
  const total = Number(liters) * Number(price);

  // Чекбокс: після помилки беремо значення з відправленої форми
  const fullTankDefault = state?.values ? state.values.fullTank === "on" : (initial.fullTank ?? true);

  return (
    <form action={formAction} className="card grid gap-4 sm:grid-cols-2" noValidate>
      <FormField label="Дата *" name="date" errors={e}>
        <input id="date" name="date" type="date" className="input" defaultValue={v("date")} />
      </FormField>
      <FormField label="Пробіг, км *" name="mileage" errors={e}>
        <input id="mileage" name="mileage" type="number" inputMode="numeric" className="input" defaultValue={v("mileage")} />
      </FormField>
      <FormField label="Літри *" name="liters" errors={e}>
        <input
          id="liters"
          name="liters"
          type="number"
          step="0.01"
          inputMode="decimal"
          className="input"
          defaultValue={v("liters")}
          onChange={(ev) => setLiters(ev.target.value)}
        />
      </FormField>
      <FormField label="Ціна за літр, грн *" name="pricePerLiter" errors={e}>
        <input
          id="pricePerLiter"
          name="pricePerLiter"
          type="number"
          step="0.01"
          inputMode="decimal"
          className="input"
          defaultValue={v("pricePerLiter")}
          onChange={(ev) => setPrice(ev.target.value)}
        />
      </FormField>
      <FormField label="АЗС" name="station" errors={e}>
        <input id="station" name="station" className="input" defaultValue={v("station")} placeholder="WOG, ОККО, UPG…" />
      </FormField>
      <div className="flex flex-col justify-end">
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
          <input type="checkbox" name="fullTank" defaultChecked={fullTankDefault} className="h-4 w-4 accent-accent" />
          Повний бак
        </label>
      </div>
      <div className="rounded-lg bg-bg px-3 py-2 text-sm sm:col-span-2">
        Сума: <span className="font-semibold">{total > 0 ? formatMoney(total) : "—"}</span>
        <p className="mt-1 text-xs text-muted">
          Позначайте «Повний бак», якщо заправились до відсічки — так розраховується точна витрата л/100 км.
        </p>
      </div>
      <FormActions message={state?.message} pending={pending} submitLabel={submitLabel} cancelHref={cancelHref} />
    </form>
  );
}
