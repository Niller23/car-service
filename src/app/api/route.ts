// GET /api — перелік доступних ендпоінтів (зручно показати комісії)
import { ok } from "@/lib/api";

export function GET() {
  return ok({
    name: "АвтоЖурнал REST API",
    auth: "cookie-сесія (спершу увійдіть на сайті). Без входу — 401.",
    endpoints: [
      { method: "GET", path: "/api/cars", description: "Список авто користувача" },
      { method: "GET", path: "/api/cars/:id", description: "Авто з усіма записами, середньою витратою і статусами нагадувань" },
      { method: "GET", path: "/api/stats?car=all|:id&period=1|3|6|12", description: "Статистика витрат за період, вартість володіння" },
      { method: "GET", path: "/api/calc/consumption?distance=700&liters=42&price=56.9", description: "Витрата пального л/100 км (публічний)" },
      { method: "GET", path: "/api/calc/trip?distance=540&consumption=8.4&price=56.9&people=2", description: "Вартість поїздки (публічний)" },
      { method: "GET", path: "/api/calc/range?liters=20&consumption=8.4", description: "Запас ходу (публічний)" },
    ],
  });
}
