// Форматування для відображення: дати ДД.ММ.РРРР, гроші в грн, пробіг у км.
import { CURRENCY } from "./constants";

// "2026-12-15" → "15.12.2026"
export function formatDate(value: string | Date) {
  const iso = typeof value === "string" ? value : value.toISOString().slice(0, 10);
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

// 12345.6 → "12 345,60 грн"
export function formatMoney(value: number | string) {
  const n = Number(value);
  return `${n.toLocaleString("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${CURRENCY}`;
}

// 245000 → "245 000 км"
export function formatKm(value: number | string) {
  return `${Number(value).toLocaleString("uk-UA")} км`;
}

// Сьогоднішня дата у форматі YYYY-MM-DD за київським часом.
// (Сервер Vercel працює в UTC — без часового поясу з 00:00 до 02:00 «сьогодні» було б учорашнім днем.)
// Локаль en-CA форматує дату саме як YYYY-MM-DD.
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date());
}

// 4.333 → "4,3" (українська десяткова кома)
export function formatNumber(value: number | string, digits = 1) {
  return Number(value).toLocaleString("uk-UA", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// Округлення грошей до копійок «за правилами» (1.005 → 1.01).
// Звичайний toFixed помиляється через двійкове представлення дробів: (1.005).toFixed(2) = "1.00".
export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Чи може число бути id у базі: ціле від 1 до максимуму типу integer у PostgreSQL.
// Без цієї перевірки /cars/99999999999 давав помилку 500 (число не влазить в integer).
export const MAX_DB_INT = 2_147_483_647;
export function isDbId(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_DB_INT;
}
