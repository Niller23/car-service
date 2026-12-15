// GET /api/calc/consumption?distance=700&liters=42&price=56.9 — публічний калькулятор витрати
import { ok, parseQuery, round2 } from "@/lib/api";
import { calcConsumption } from "@/lib/calculations";
import { calcConsumptionSchema } from "@/lib/validation";

export function GET(req: Request) {
  const q = parseQuery(req.url, calcConsumptionSchema);
  if (!q.data) return q.response;
  return ok({ input: q.data, result: round2(calcConsumption(q.data.distance, q.data.liters, q.data.price)) });
}
