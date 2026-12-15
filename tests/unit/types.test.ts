// Unit-тести меж значень: id, гроші, дати. Запуск: npm test
// Кожен тест тут відповідає реальній проблемі, яку ми знайшли під час перевірки.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { isDbId, MAX_DB_INT, roundMoney } from "../../src/lib/format";
import { expenseSchema, fuelSchema } from "../../src/lib/validation";

describe("id з адреси", () => {
  test("звичайні id проходять", () => {
    assert.ok(isDbId(1));
    assert.ok(isDbId(MAX_DB_INT));
  });
  test("завеликий id (не влазить в integer PostgreSQL) — відхиляється, а не помилка 500", () =>
    assert.equal(isDbId(99999999999), false));
  test("нуль, мінус, дріб і NaN — відхиляються", () => {
    for (const v of [0, -1, 1.5, NaN, Infinity]) assert.equal(isDbId(v), false);
  });
});

describe("Округлення грошей", () => {
  test("1.005 → 1.01 (звичайний toFixed дав би 1.00)", () => assert.equal(roundMoney(1.005), 1.01));
  test("0.1 + 0.2 → 0.3", () => assert.equal(roundMoney(0.1 + 0.2), 0.3));
  test("сума заправки рахується з уже округлених літрів і ціни", () => {
    const liters = roundMoney(42.555); // 42.56
    const price = roundMoney(56.905); // 56.91
    assert.equal(roundMoney(liters * price), 2422.09);
  });
});

describe("Межі дат", () => {
  const fuel = { mileage: "1000", liters: "40", pricePerLiter: "56", station: "" };
  const expense = { category: "wash", amount: "200", note: "" };
  test("дата в майбутньому — помилка", () => assert.ok(!fuelSchema.safeParse({ ...fuel, date: "2999-01-01" }).success));
  test("дата до 1990 року — помилка", () => assert.ok(!expenseSchema.safeParse({ ...expense, date: "0001-01-01" }).success));
  test("неіснуюча дата 31.02 — помилка", () => assert.ok(!expenseSchema.safeParse({ ...expense, date: "2026-02-31" }).success));
  test("29.02 високосного року — ок", () => assert.ok(expenseSchema.safeParse({ ...expense, date: "2024-02-29" }).success));
});
