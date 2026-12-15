"use client";
// Графіки аналітики (бібліотека Recharts). Клієнтський компонент — графіки малюються в браузері,
// а дані для них готує сервер (src/lib/analytics.ts).
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { SERIES } from "@/lib/chart-colors";
import { formatMoney, formatNumber } from "@/lib/format";
const GRID = "#e3e6eb";
const TEXT = "#6b7280";

const MONTHS_SHORT = ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"];
const monthLabel = (ym: string) => `${MONTHS_SHORT[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`;
const dateLabel = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
// 7500 → "7,5 тис", 15000 → "15 тис"
const shortMoney = (v: number) =>
  v >= 1000 ? `${formatNumber(v / 1000, v % 1000 === 0 ? 0 : 1)} тис` : formatNumber(v, 0);
const wholeMoney = (v: number) => `${formatNumber(v, 0)} грн`;

const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: `1px solid ${GRID}`, fontSize: 13, boxShadow: "0 4px 12px rgba(0,0,0,.08)" },
  labelStyle: { color: "#1f2430", fontWeight: 600, marginBottom: 4 },
};

// ---------- Кругова (кільцева) діаграма: частки витрат ----------
export function SpendingPie({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="h-48 w-48 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="100%" stroke="#fff" strokeWidth={2} isAnimationActive={false}>
              {data.map((d, i) => (
                <Cell key={d.name} fill={SERIES[i]} />
              ))}
            </Pie>
            <Tooltip {...tooltipStyle} formatter={(v) => formatMoney(Number(v))} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Легенда з сумами і відсотками — ідентичність не лише кольором */}
      <ul className="w-full space-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm" style={{ background: SERIES[i] }} />
              {d.name}
            </span>
            <span className="text-right">
              <span className="font-medium">{wholeMoney(d.value)}</span>{" "}
              <span className="inline-block w-9 text-muted">{total > 0 ? Math.round((d.value / total) * 100) : 0}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Стовпчикова діаграма: витрати по місяцях (стовпчики складені з трьох груп) ----------
export function MonthlyBars({ data }: { data: { month: string; service: number; fuel: number; other: number }[] }) {
  const series = [
    { key: "service", name: "ТО і ремонти" },
    { key: "fuel", name: "Пальне" },
    { key: "other", name: "Інші" },
  ];
  return (
    <div>
      <Legend items={series.map((s) => s.name)} />
      <div className="h-64">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fill: TEXT, fontSize: 12 }} axisLine={{ stroke: GRID }} tickLine={false} />
            <YAxis tickFormatter={shortMoney} tick={{ fill: TEXT, fontSize: 12 }} axisLine={false} tickLine={false} width={68} />
            <Tooltip {...tooltipStyle} cursor={{ fill: "rgba(0,0,0,.04)" }} labelFormatter={(l) => monthLabel(String(l))} formatter={(v) => formatMoney(Number(v))} />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                stackId="a"
                fill={SERIES[i]}
                maxBarSize={24}
                stroke="#fff"
                strokeWidth={1}
                // Заокруглюємо лише верх верхнього сегмента
                radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// ---------- Лінійна діаграма: витрата пального л/100 км ----------
export function ConsumptionLine({
  data,
  cars,
  average,
}: {
  data: { date: string; carId: number; consumption: number }[];
  cars: { id: number; name: string; color: string }[];
  average: number | null;
}) {
  // Перетворюємо в рядки {date, car_1: 8.1, car_2: 5.3} — по одній лінії на авто
  const rows: Record<string, string | number>[] = [];
  for (const p of data) {
    const row = { date: p.date, [`car_${p.carId}`]: p.consumption };
    rows.push(row);
  }
  const single = cars.length === 1;
  // Цілі межі осі Y з запасом 1 л: щоб підписи не дублювались після округлення
  const values = data.map((p) => p.consumption);
  const yMin = Math.max(0, Math.floor(Math.min(...values)) - 1);
  const yMax = Math.ceil(Math.max(...values)) + 1;

  return (
    <div>
      {!single && <Legend items={cars.map((c) => c.name)} colors={cars.map((c) => c.color)} />}
      <div className="h-64">
        <ResponsiveContainer>
          <LineChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="date" tickFormatter={dateLabel} tick={{ fill: TEXT, fontSize: 12 }} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={24} />
            <YAxis domain={[yMin, yMax]} allowDecimals={false} tickFormatter={(v) => formatNumber(v, 0)} tick={{ fill: TEXT, fontSize: 12 }} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              {...tooltipStyle}
              labelFormatter={(l) => `Заправка ${dateLabel(String(l))}`}
              formatter={(v, name) => [`${formatNumber(Number(v))} л/100 км`, name]}
            />
            {single && average !== null && (
              <ReferenceLine
                y={average}
                stroke={TEXT}
                strokeWidth={1.5}
                strokeDasharray="6 4"
                label={{ value: `середня ${formatNumber(average)}`, position: "insideTopRight", fill: TEXT, fontSize: 12 }}
              />
            )}
            {cars.map((c) => (
              <Line
                key={c.id}
                dataKey={`car_${c.id}`}
                name={c.name}
                stroke={c.color}
                strokeWidth={2}
                dot={{ r: 4, fill: c.color, stroke: "#fff", strokeWidth: 2 }}
                activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Legend({ items, colors = SERIES }: { items: string[]; colors?: string[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {items.map((name, i) => (
        <li key={name} className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm" style={{ background: colors[i] }} />
          {name}
        </li>
      ))}
    </ul>
  );
}
