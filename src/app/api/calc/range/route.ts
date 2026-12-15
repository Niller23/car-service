// GET /api/calc/range?liters=20&consumption=8.4 — запас ходу
import { ok, parseQuery, round2 } from "@/lib/api";
import { calcRange } from "@/lib/calculations";
import { calcRangeSchema } from "@/lib/validation";

export function GET(req: Request) {
  const q = parseQuery(req.url, calcRangeSchema);
  if (!q.data) return q.response;
  return ok({ input: q.data, result: round2(calcRange(q.data.liters, q.data.consumption)) });
}
