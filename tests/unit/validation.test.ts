// Unit-тести валідації форм (src/lib/validation.ts). Запуск: npm test
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { carSchema, fuelSchema, passwordSchema, registerSchema, reminderSchema } from "../../src/lib/validation";

const car = { make: "Škoda", model: "Octavia", year: "2016", engine: "", fuelType: "diesel", plate: "", vin: "", currentMileage: "180000" };
const errorFields = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : [...new Set(r.error!.issues.map((i) => String(i.path[0])))].sort();

describe("Реєстрація", () => {
  test("коректні дані проходять, email приводиться до нижнього регістру", () => {
    const r = registerSchema.safeParse({ name: "Назар", email: "  Test@Mail.COM ", password: "Secret123" });
    assert.ok(r.success);
    assert.equal(r.data.email, "test@mail.com");
  });
  test("слабкий пароль відхиляється", () => {
    assert.ok(!registerSchema.safeParse({ name: "Назар", email: "a@b.ua", password: "short1" }).success);
    assert.ok(!registerSchema.safeParse({ name: "Назар", email: "a@b.ua", password: "onlyletters" }).success);
    assert.ok(!registerSchema.safeParse({ name: "Назар", email: "a@b.ua", password: "12345678" }).success);
  });
  test("некоректний email відхиляється", () =>
    assert.deepEqual(errorFields(registerSchema.safeParse({ name: "Назар", email: "not-email", password: "Secret123" })), ["email"]));
});

describe("Авто", () => {
  test("коректне авто: порожні поля → null, номер великими літерами", () => {
    const r = carSchema.safeParse({ ...car, plate: "bc 1234 aa" });
    assert.ok(r.success);
    assert.equal(r.data.plate, "BC 1234 AA");
    assert.equal(r.data.engine, null);
    assert.equal(r.data.vin, null);
    assert.equal(r.data.year, 2016);
  });
  test("порожній пробіг — помилка, а не 0 (баг, знайдений під час тестування)", () =>
    assert.deepEqual(errorFields(carSchema.safeParse({ ...car, currentMileage: "" })), ["currentMileage"]));
  test("пробіг 0, введений явно, — допустимий", () => assert.ok(carSchema.safeParse({ ...car, currentMileage: "0" }).success));
  test("рік поза межами", () => {
    assert.ok(!carSchema.safeParse({ ...car, year: "1800" }).success);
    assert.ok(!carSchema.safeParse({ ...car, year: "2100" }).success);
  });
  test("VIN: 17 символів без I, O, Q", () => {
    assert.ok(carSchema.safeParse({ ...car, vin: "wdb2102161a123456" }).success);
    assert.ok(!carSchema.safeParse({ ...car, vin: "123" }).success);
    assert.ok(!carSchema.safeParse({ ...car, vin: "WDB2102161O123456" }).success);
  });
  test("невідомий тип пального", () => assert.deepEqual(errorFields(carSchema.safeParse({ ...car, fuelType: "kerosene" })), ["fuelType"]));
});

describe("Заправка", () => {
  const fuel = { date: "2026-12-01", mileage: "1000", liters: "42.5", pricePerLiter: "56.9", station: "" };
  test("позначений чекбокс → fullTank = true, відсутній → false", () => {
    assert.equal(fuelSchema.parse({ ...fuel, fullTank: "on" }).fullTank, true);
    assert.equal(fuelSchema.parse(fuel).fullTank, false);
  });
  test("нуль літрів і порожня ціна — помилки", () =>
    assert.deepEqual(errorFields(fuelSchema.safeParse({ ...fuel, liters: "0", pricePerLiter: "" })), ["liters", "pricePerLiter"]));
  test("некоректна дата", () => assert.deepEqual(errorFields(fuelSchema.safeParse({ ...fuel, date: "31.12.2026" })), ["date"]));
});

describe("Нагадування", () => {
  const rem = { title: "Мастило", category: "oil", intervalKm: "", intervalMonths: "", lastDoneMileage: "1000", lastDoneDate: "2026-01-01" };
  test("без жодного інтервалу — помилка", () => assert.ok(!reminderSchema.safeParse(rem).success));
  test("достатньо одного інтервалу; порожній → null", () => {
    const r = reminderSchema.parse({ ...rem, intervalMonths: "12" });
    assert.equal(r.intervalMonths, 12);
    assert.equal(r.intervalKm, null);
  });
});

describe("Зміна пароля", () => {
  test("паролі не збігаються", () =>
    assert.deepEqual(errorFields(passwordSchema.safeParse({ currentPassword: "Old12345", newPassword: "New12345", confirmPassword: "New99999" })), ["confirmPassword"]));
  test("новий пароль такий самий, як поточний", () =>
    assert.deepEqual(errorFields(passwordSchema.safeParse({ currentPassword: "Same1234", newPassword: "Same1234", confirmPassword: "Same1234" })), ["newPassword"]));
  test("коректна зміна", () =>
    assert.ok(passwordSchema.safeParse({ currentPassword: "Old12345", newPassword: "New12345", confirmPassword: "New12345" }).success));
});
