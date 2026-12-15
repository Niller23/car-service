// Unit-тести формул (src/lib/calculations.ts). Запуск: npm test
// Використовується вбудований у Node.js модуль node:test — без сторонніх бібліотек.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  addMonths,
  calcConsumption,
  calcFuelConsumption,
  calcOwnership,
  calcRange,
  calcReminder,
  calcTripCost,
} from "../../src/lib/calculations";

const close = (actual: number | null, expected: number, digits = 2) =>
  assert.equal(Number(actual?.toFixed(digits)), Number(expected.toFixed(digits)));

describe("Витрата пального: від повного до повного", () => {
  test("приклад з пояснювальної записки (з неповною заправкою посередині)", () => {
    const { segments, average } = calcFuelConsumption([
      { id: 1, date: "2026-01-01", mileage: 1000, liters: 50, fullTank: true },
      { id: 2, date: "2026-02-01", mileage: 1500, liters: 30, fullTank: true },
      { id: 3, date: "2026-03-01", mileage: 2000, liters: 20, fullTank: false },
      { id: 4, date: "2026-04-01", mileage: 2500, liters: 15, fullTank: true },
    ]);
    assert.equal(segments.length, 2);
    close(segments[0].consumption, 6.0); // 30 л / 500 км
    close(segments[1].consumption, 3.5); // (20 + 15) л / 1000 км
    close(average, 4.33); // 65 л / 1500 км — зважене середнє
  });

  test("порядок записів не важливий (сортується за пробігом)", () => {
    const { average } = calcFuelConsumption([
      { id: 2, date: "2026-02-01", mileage: 1700, liters: 42, fullTank: true },
      { id: 1, date: "2026-01-01", mileage: 1000, liters: 50, fullTank: true },
    ]);
    close(average, 6.0);
  });

  test("без двох повних заправок витрату порахувати неможливо → null", () => {
    assert.equal(calcFuelConsumption([]).average, null);
    assert.equal(calcFuelConsumption([{ id: 1, date: "x", mileage: 100, liters: 40, fullTank: true }]).average, null);
    assert.equal(
      calcFuelConsumption([
        { id: 1, date: "x", mileage: 100, liters: 40, fullTank: false },
        { id: 2, date: "y", mileage: 600, liters: 30, fullTank: false },
      ]).average,
      null,
    );
  });

  test("неповні заправки ДО першої повної ігноруються", () => {
    const { average } = calcFuelConsumption([
      { id: 1, date: "a", mileage: 0, liters: 10, fullTank: false },
      { id: 2, date: "b", mileage: 100, liters: 50, fullTank: true },
      { id: 3, date: "c", mileage: 600, liters: 40, fullTank: true },
    ]);
    close(average, 8.0); // лише 40 л / 500 км
  });

  test("однаковий пробіг (відстань 0) не дає ділення на нуль", () => {
    const { segments } = calcFuelConsumption([
      { id: 1, date: "a", mileage: 500, liters: 50, fullTank: true },
      { id: 2, date: "a", mileage: 500, liters: 2, fullTank: true },
    ]);
    assert.equal(segments.length, 0);
  });
});

describe("Додавання місяців до дати", () => {
  test("звичайний випадок", () => assert.equal(addMonths("2026-06-15", 12), "2027-06-15"));
  test("31 січня + 1 місяць = 28 лютого", () => assert.equal(addMonths("2026-01-31", 1), "2026-02-28"));
  test("високосний рік: 31.01.2028 + 1 = 29.02.2028", () => assert.equal(addMonths("2028-01-31", 1), "2028-02-29"));
  test("перехід через рік", () => assert.equal(addMonths("2026-11-10", 3), "2027-02-10"));
  test("від'ємні місяці", () => assert.equal(addMonths("2026-03-01", -3), "2025-12-01"));
});

describe("Статус нагадування про ТО", () => {
  const r = { intervalKm: 10_000, intervalMonths: 12, lastDoneMileage: 100_000, lastDoneDate: "2026-01-10" };

  test("✅ ок — далеко і за пробігом, і за датою", () => {
    const c = calcReminder(r, 105_000, "2026-06-01");
    assert.equal(c.status, "ok");
    assert.equal(c.nextMileage, 110_000);
    assert.equal(c.nextDate, "2027-01-10");
    assert.equal(c.kmLeft, 5_000);
  });
  test("⚠️ скоро — залишилось ≤ 1000 км", () => assert.equal(calcReminder(r, 109_000, "2026-06-01").status, "soon"));
  test("⚠️ скоро — залишилось ≤ 30 днів", () => assert.equal(calcReminder(r, 101_000, "2026-12-20").status, "soon"));
  test("❌ прострочено за пробігом", () => assert.equal(calcReminder(r, 110_000, "2026-06-01").status, "overdue"));
  test("❌ прострочено за датою", () => assert.equal(calcReminder(r, 101_000, "2027-01-10").status, "overdue"));
  test("прострочення важливіше за «скоро»", () => assert.equal(calcReminder(r, 112_000, "2026-12-20").status, "overdue"));
  test("лише інтервал у місяцях — пробіг не враховується", () => {
    const c = calcReminder({ ...r, intervalKm: null }, 999_999, "2026-06-01");
    assert.equal(c.status, "ok");
    assert.equal(c.nextMileage, null);
    assert.equal(c.kmLeft, null);
  });
  test("лише інтервал у км — дата не враховується", () => {
    const c = calcReminder({ ...r, intervalMonths: null }, 105_000, "2030-01-01");
    assert.equal(c.status, "ok");
    assert.equal(c.nextDate, null);
  });
});

describe("Калькулятори", () => {
  test("витрата: 700 км, 42 л, 56.90 грн/л", () => {
    const c = calcConsumption(700, 42, 56.9);
    close(c.consumption, 6.0);
    close(c.kmPerLiter, 16.67);
    close(c.costPerKm!, 3.41);
  });
  test("витрата без ціни → вартість 1 км = null", () => assert.equal(calcConsumption(100, 8).costPerKm, null));
  test("поїздка: 540 км × 8.4 л/100 × 56.90 грн, на 2 людей", () => {
    const t = calcTripCost(540, 8.4, 56.9, 2);
    close(t.liters, 45.36);
    close(t.cost, 2580.98);
    close(t.perPerson, 1290.49);
  });
  test("поїздка: 0 людей рахується як 1", () => close(calcTripCost(100, 10, 50, 0).perPerson, 500));
  test("запас ходу: 20 л при 8 л/100 км = 250 км", () => close(calcRange(20, 8).rangeKm, 250));
  test("вартість володіння: 120 000 грн за 12 міс., 20 000 км", () => {
    const o = calcOwnership(120_000, 12, 20_000);
    close(o.perMonth, 10_000);
    close(o.perYear, 120_000);
    close(o.perKm!, 6);
  });
  test("вартість володіння без пробігу → вартість 1 км = null", () => assert.equal(calcOwnership(1000, 1, 0).perKm, null));
});
