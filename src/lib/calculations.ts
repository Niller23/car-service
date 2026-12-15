// Розрахунки: середня витрата пального і статус нагадувань про ТО.
// Тут немає звернень до бази — лише чисті функції, які легко перевірити.

// ---------- Витрата пального: метод «від повного бака до повного бака» ----------
// Ідея: якщо заправились до повного, а потім знову до повного, то все пальне,
// залите ПІСЛЯ першого повного бака (включно з другим), — це те, що авто спалило
// на відрізку між цими двома заправками.
//   витрата = залиті літри / пройдені км × 100
// Неповні заправки між двома повними просто додаються до літрів відрізка.

export type FuelInput = { id: number; date: string; mileage: number; liters: number; fullTank: boolean };

export type FuelSegment = {
  toId: number; // id заправки, якою закінчується відрізок
  date: string;
  distance: number; // км
  liters: number;
  consumption: number; // л/100 км
};

export function calcFuelConsumption(records: FuelInput[]) {
  // Сортуємо за пробігом (від меншого до більшого)
  const sorted = [...records].sort((a, b) => a.mileage - b.mileage);
  const segments: FuelSegment[] = [];

  let lastFull: FuelInput | null = null; // остання повна заправка
  let litersSinceFull = 0; // літри, залиті після неї

  for (const r of sorted) {
    if (lastFull) litersSinceFull += r.liters;

    if (r.fullTank) {
      if (lastFull) {
        const distance = r.mileage - lastFull.mileage;
        if (distance > 0) {
          segments.push({
            toId: r.id,
            date: r.date,
            distance,
            liters: litersSinceFull,
            consumption: (litersSinceFull / distance) * 100,
          });
        }
      }
      // Починаємо новий відрізок від цієї повної заправки
      lastFull = r;
      litersSinceFull = 0;
    }
  }

  // Середня витрата = усі літри відрізків / усі км відрізків × 100
  // (а не середнє арифметичне відрізків — так довгі поїздки мають більшу вагу)
  const totalLiters = segments.reduce((s, x) => s + x.liters, 0);
  const totalDistance = segments.reduce((s, x) => s + x.distance, 0);
  const average = totalDistance > 0 ? (totalLiters / totalDistance) * 100 : null;

  return { segments, average };
}

// ---------- Нагадування про ТО ----------

export type ReminderStatus = "ok" | "soon" | "overdue";

export const SOON_KM = 1000; // «скоро», якщо залишилось ≤ 1000 км
export const SOON_DAYS = 30; // або ≤ 30 днів

export type ReminderInput = {
  intervalKm: number | null;
  intervalMonths: number | null;
  lastDoneMileage: number;
  lastDoneDate: string; // YYYY-MM-DD
};

// Додає місяці до дати "YYYY-MM-DD" (31.01 + 1 міс. → 28/29.02, а не 03.03)
export function addMonths(isoDate: string, months: number) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);
}

export function calcReminder(r: ReminderInput, currentMileage: number, todayIso: string) {
  // Наступне ТО: за пробігом і/або за датою — що настане раніше
  const nextMileage = r.intervalKm ? r.lastDoneMileage + r.intervalKm : null;
  const nextDate = r.intervalMonths ? addMonths(r.lastDoneDate, r.intervalMonths) : null;

  const kmLeft = nextMileage !== null ? nextMileage - currentMileage : null;
  const daysLeft = nextDate !== null ? daysBetween(todayIso, nextDate) : null;

  let status: ReminderStatus = "ok";
  if ((kmLeft !== null && kmLeft <= 0) || (daysLeft !== null && daysLeft <= 0)) {
    status = "overdue";
  } else if ((kmLeft !== null && kmLeft <= SOON_KM) || (daysLeft !== null && daysLeft <= SOON_DAYS)) {
    status = "soon";
  }

  return { nextMileage, nextDate, kmLeft, daysLeft, status };
}

// ---------- Калькулятори ----------

// Витрата за однією поїздкою/заправкою: проїхали distanceKm, витратили liters
export function calcConsumption(distanceKm: number, liters: number, pricePerLiter?: number) {
  const per100 = (liters / distanceKm) * 100;
  return {
    consumption: per100, // л/100 км
    kmPerLiter: distanceKm / liters, // км на 1 л
    costPerKm: pricePerLiter ? (liters * pricePerLiter) / distanceKm : null, // грн за 1 км (лише пальне)
  };
}

// Вартість поїздки: відстань × витрата × ціна; можна поділити на пасажирів
export function calcTripCost(distanceKm: number, consumption: number, pricePerLiter: number, people = 1) {
  const liters = (distanceKm * consumption) / 100;
  const cost = liters * pricePerLiter;
  return { liters, cost, perPerson: cost / Math.max(1, people) };
}

// Запас ходу: скільки км можна проїхати на залишку пального
export function calcRange(litersLeft: number, consumption: number) {
  return { rangeKm: (litersLeft / consumption) * 100 };
}

// Вартість володіння: витрати за період → на місяць, на рік, на 1 км
export function calcOwnership(totalSpent: number, months: number, distanceKm: number) {
  const perMonth = months > 0 ? totalSpent / months : 0;
  return {
    perMonth,
    perYear: perMonth * 12,
    perKm: distanceKm > 0 ? totalSpent / distanceKm : null,
    perDay: perMonth / 30.44, // середня кількість днів у місяці
  };
}
