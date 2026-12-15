// GET /api/calc/trip?distance=540&consumption=8.4&price=56.9&people=2 — вартість поїздки
import { ok, parseQuery, round2 } from "@/lib/api";
import { calcTripCost } from "@/lib/calculations";
import { calcTripSchema } from "@/lib/validation";

export function GET(req: Request) {
  const q = parseQuery(req.url, calcTripSchema);
  if (!q.data) return q.response;
  const { distance, consumption, price, people } = q.data;
  return ok({ input: q.data, result: round2(calcTripCost(distance, consumption, price, people)) });
}
