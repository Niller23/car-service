"use client";
// Калькулятори: рахують одразу під час введення (у браузері).
// Формули — ті самі функції з src/lib/calculations.ts, що використовує і REST API.
import { useState } from "react";
import { calcConsumption, calcRange, calcTripCost } from "@/lib/calculations";
import { formatMoney, formatNumber } from "@/lib/format";

export type CarHint = { id: number; name: string; consumption: number | null; price: number | null };

// Число з поля вводу: приймаємо і кому, і крапку ("8,4" → 8.4)
const num = (v: string) => {
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
};

function Field({ label, value, onChange, suffix }: { label: string; value: string; onChange: (v: string) => void; suffix: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="relative">
        <input className="input pr-16" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">{suffix}</span>
      </div>
    </label>
  );
}

function Result({ items }: { items: { label: string; value: string; main?: boolean }[] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-bg p-4">
      {items.map((i) => (
        <div key={i.label} className={i.main ? "col-span-2" : ""}>
          <dt className="text-xs text-muted">{i.label}</dt>
          <dd className={i.main ? "text-2xl font-bold text-accent" : "font-semibold"}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Кнопки «підставити з авто»
function CarPicker({ cars, onPick }: { cars: CarHint[]; onPick: (c: CarHint) => void }) {
  const usable = cars.filter((c) => c.consumption !== null);
  if (usable.length === 0) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted">Підставити з авто:</span>
      {usable.map((c) => (
        <button key={c.id} type="button" onClick={() => onPick(c)} className="rounded-full border border-line bg-white px-3 py-1 hover:border-accent hover:text-accent">
          {c.name}
        </button>
      ))}
    </div>
  );
}

const dash = "—";

export default function Calculators({ cars }: { cars: CarHint[] }) {
  // 1. Витрата
  const [cDist, setCDist] = useState("700");
  const [cLiters, setCLiters] = useState("42");
  const [cPrice, setCPrice] = useState("56,90");
  const cd = num(cDist), cl = num(cLiters), cp = num(cPrice);
  const cons = cd && cl ? calcConsumption(cd, cl, cp ?? undefined) : null;

  // 2. Поїздка
  const [tDist, setTDist] = useState("540");
  const [tCons, setTCons] = useState("6,5");
  const [tPrice, setTPrice] = useState("56,90");
  const [tPeople, setTPeople] = useState("1");
  const td = num(tDist), tc = num(tCons), tp = num(tPrice), tn = Math.max(1, Math.floor(num(tPeople) ?? 1));
  const trip = td && tc && tp ? calcTripCost(td, tc, tp, tn) : null;

  // 3. Запас ходу
  const [rLiters, setRLiters] = useState("15");
  const [rCons, setRCons] = useState("6,5");
  const rl = num(rLiters), rc = num(rCons);
  const range = rl && rc ? calcRange(rl, rc) : null;

  const fmt = (n: number) => formatNumber(n);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <section className="card">
        <h2 className="font-semibold">⛽ Витрата пального</h2>
        <p className="mb-4 text-xs text-muted">Скільки проїхали і скільки залили після заправки «до повного»</p>
        <div className="space-y-3">
          <Field label="Проїхано" value={cDist} onChange={setCDist} suffix="км" />
          <Field label="Залито" value={cLiters} onChange={setCLiters} suffix="л" />
          <Field label="Ціна (необов'язково)" value={cPrice} onChange={setCPrice} suffix="грн/л" />
        </div>
        <Result
          items={[
            { label: "Витрата", value: cons ? `${fmt(cons.consumption)} л/100 км` : dash, main: true },
            { label: "На 1 літрі", value: cons ? `${fmt(cons.kmPerLiter)} км` : dash },
            { label: "Пальне на 1 км", value: cons?.costPerKm ? formatMoney(cons.costPerKm) : dash },
          ]}
        />
      </section>

      <section className="card">
        <h2 className="font-semibold">🗺️ Вартість поїздки</h2>
        <p className="mb-3 text-xs text-muted">Скільки пального і грошей піде на поїздку</p>
        <CarPicker
          cars={cars}
          onPick={(c) => {
            setTCons(formatNumber(c.consumption!));
            if (c.price) setTPrice(formatNumber(c.price, 2));
          }}
        />
        <div className="space-y-3">
          <Field label="Відстань" value={tDist} onChange={setTDist} suffix="км" />
          <Field label="Витрата" value={tCons} onChange={setTCons} suffix="л/100" />
          <Field label="Ціна пального" value={tPrice} onChange={setTPrice} suffix="грн/л" />
          <Field label="Людей у поїздці" value={tPeople} onChange={setTPeople} suffix="осіб" />
        </div>
        <Result
          items={[
            { label: "Вартість поїздки", value: trip ? formatMoney(trip.cost) : dash, main: true },
            { label: "Пального", value: trip ? `${fmt(trip.liters)} л` : dash },
            { label: "З людини", value: trip ? formatMoney(trip.perPerson) : dash },
          ]}
        />
      </section>

      <section className="card">
        <h2 className="font-semibold">📏 Запас ходу</h2>
        <p className="mb-3 text-xs text-muted">Скільки ще можна проїхати на залишку в баку</p>
        <CarPicker cars={cars} onPick={(c) => setRCons(formatNumber(c.consumption!))} />
        <div className="space-y-3">
          <Field label="Залишок у баку" value={rLiters} onChange={setRLiters} suffix="л" />
          <Field label="Витрата" value={rCons} onChange={setRCons} suffix="л/100" />
        </div>
        <Result
          items={[
            { label: "Можна проїхати", value: range ? `≈ ${formatNumber(range.rangeKm, 0)} км` : dash, main: true },
            { label: "З запасом 10%", value: range ? `${formatNumber(range.rangeKm * 0.9, 0)} км` : dash },
          ]}
        />
      </section>
    </div>
  );
}
