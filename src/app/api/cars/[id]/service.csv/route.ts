// GET /api/cars/:id/service.csv — експорт сервісної історії авто в CSV (відкривається в Excel)
import { apiUser, fail } from "@/lib/api";
import { SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/constants";
import { getServiceRecords, getUserCar } from "@/lib/data";
import { formatDate } from "@/lib/format";

// Одна клітинка CSV: беремо в лапки, лапки всередині подвоюємо.
// Якщо текст починається з = + - @ (або табуляції), Excel сприйме його як формулу.
// Тому перед таким текстом ставимо апостроф — Excel покаже його просто як текст.
const cell = (v: string | number | null) => {
  let text = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
};

export async function GET(_req: Request, ctx: RouteContext<"/api/cars/[id]/service.csv">) {
  const { user, response } = await apiUser();
  if (!user) return response;
  const { id } = await ctx.params;
  const car = await getUserCar(user.id, Number(id));
  if (!car) return fail(404, "Авто не знайдено");

  const records = await getServiceRecords(user.id, car.id);
  const header = ["Дата", "Пробіг, км", "Категорія", "Роботи", "Опис", "СТО", "Вартість, грн"];
  const rows = records.map((r) => [
    formatDate(r.date),
    r.mileage,
    SERVICE_CATEGORIES[r.category as ServiceCategory],
    r.title,
    r.description,
    r.serviceStation,
    Number(r.cost).toFixed(2).replace(".", ","), // десяткова кома — як очікує український Excel
  ]);

  // Роздільник ";" і BOM на початку — щоб Excel з українською локаллю правильно відкрив кирилицю і колонки
  const csv = "﻿" + [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");
  const filename = `service-${car.make}-${car.model}`.replace(/[^\w-]+/g, "_") + ".csv";

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
