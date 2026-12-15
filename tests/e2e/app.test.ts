// Наскрізний (end-to-end) тест: справжній браузер Chrome проходить сценарії користувача.
// Запуск: спершу `npm run dev` (або продакшн), потім
//   BASE_URL=http://localhost:3000 npm run test:e2e
// Потрібен встановлений Google Chrome. Тест сам створює і видаляє тестових користувачів.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { chromium, type Browser, type Page } from "playwright-core";

config({ path: ".env.local", quiet: true });

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const stamp = Date.now();
const userA = { name: "Тест А", email: `e2e-a-${stamp}@test.local`, password: "Test12345" };
const userB = { name: "Тест Б", email: `e2e-b-${stamp}@test.local`, password: "Test12345" };

let browser: Browser;
let page: Page; // браузер користувача А
let carUrl = "";
const consoleErrors: string[] = [];

// Чи видно текст на сторінці. На телефоні той самий текст є і в прихованій таблиці (для широких екранів),
// і у видимій картці — тому рахуємо лише видимі збіги.
const seen = async (p: Page, text: string) => (await p.locator(`text=${text} >> visible=true`).count()) > 0;

// Чи є горизонтальна прокрутка (сторінка ширша за екран)
const overflow = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function register(p: Page, u: typeof userA) {
  await p.goto(`${BASE}/register`);
  await p.fill("#name", u.name);
  await p.fill("#email", u.email);
  await p.fill("#password", u.password);
  await p.click("button:has-text('Створити акаунт')");
  await p.waitForURL("**/dashboard");
}

before(async () => {
  browser = await chromium.launch({ channel: "chrome" });
  page = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
});

after(async () => {
  await browser?.close();
  // Прибираємо тестових користувачів (їхні авто і записи видаляться каскадно)
  if (process.env.DATABASE_URL) {
    await neon(process.env.DATABASE_URL)`delete from users where email like ${`e2e-%-${stamp}@test.local`}`;
  }
});

describe("Авторизація", () => {
  test("без входу захищені сторінки перекидають на /login", async () => {
    await page.goto(`${BASE}/dashboard`);
    assert.match(page.url(), /\/login$/);
  });

  test("API без входу повертає 401", async () => {
    const res = await page.request.get(`${BASE}/api/cars`);
    assert.equal(res.status(), 401);
  });

  test("реєстрація: слабкий пароль → помилка, email не стирається", async () => {
    await page.goto(`${BASE}/register`);
    await page.fill("#name", userA.name);
    await page.fill("#email", userA.email);
    await page.fill("#password", "short");
    await page.click("button:has-text('Створити акаунт')");
    await page.waitForSelector(".field-error");
    assert.match(await page.textContent(".field-error") ?? "", /8 символів/);
    assert.equal(await page.inputValue("#email"), userA.email);
  });

  test("успішна реєстрація → дашборд з порожнім станом", async () => {
    await page.fill("#password", userA.password);
    await page.click("button:has-text('Створити акаунт')");
    await page.waitForURL("**/dashboard");
    assert.ok(await seen(page, "Почнемо з вашого авто"));
  });

  test("повторна реєстрація з тим самим email → помилка", async () => {
    const other = await (await browser.newContext()).newPage();
    await other.goto(`${BASE}/register`);
    await other.fill("#name", "Хтось");
    await other.fill("#email", userA.email);
    await other.fill("#password", "Other1234");
    await other.click("button:has-text('Створити акаунт')");
    await other.waitForSelector(".field-error");
    assert.match(await other.textContent(".field-error") ?? "", /вже існує/);
    await other.context().close();
  });
});

describe("Авто і записи", () => {
  test("порожня форма авто → 4 помилки", async () => {
    await page.goto(`${BASE}/cars/new`);
    await page.click("button:has-text('Додати авто')");
    await page.waitForSelector(".field-error");
    assert.equal(await page.locator(".field-error").count(), 4);
  });

  test("додати авто", async () => {
    await page.fill("#make", "Škoda");
    await page.fill("#model", "Octavia");
    await page.fill("#year", "2016");
    await page.selectOption("#fuelType", "diesel");
    await page.fill("#currentMileage", "180000");
    await page.fill("#plate", "bc 1234 aa");
    await page.click("button:has-text('Додати авто')");
    await page.waitForURL(/\/cars\/\d+$/);
    carUrl = page.url();
    assert.ok(await seen(page, "BC 1234 AA"));
  });

  test("запис ТО оновлює пробіг авто", async () => {
    await page.goto(`${carUrl}/service/new`);
    await page.fill("#mileage", "181000");
    await page.fill("#cost", "2450.50");
    await page.fill("#title", "Заміна мастила");
    await page.click("button:has-text('Додати запис')");
    await page.waitForURL(/tab=service/);
    assert.ok(await seen(page, "181 000 км"));
  });

  test("дві повні заправки → витрата 6,0 л/100 км", async () => {
    for (const [km, l] of [["181000", "50"], ["181700", "42"]]) {
      await page.goto(`${carUrl}/fuel/new`);
      await page.fill("#mileage", km);
      await page.fill("#liters", l);
      await page.fill("#pricePerLiter", "56.90");
      await page.click("button:has-text('Додати заправку')");
      await page.waitForURL(/tab=fuel/);
    }
    assert.ok(await seen(page, "6,0 л/100 км"));
  });

  test("інша витрата", async () => {
    await page.goto(`${carUrl}/expenses/new`);
    await page.fill("#amount", "3200");
    await page.fill("#note", "ОСЦПВ");
    await page.click("button:has-text('Додати витрату')");
    await page.waitForURL(/tab=expenses/);
    assert.ok(await seen(page, "ОСЦПВ"));
  });

  test("нагадування: прострочене → «Виконано» змінює статус", async () => {
    await page.goto(`${carUrl}/reminders/new`);
    await page.fill("#title", "Заміна мастила");
    await page.fill("#intervalKm", "1000");
    await page.fill("#lastDoneMileage", "180000");
    await page.click("button:has-text('Додати нагадування')");
    await page.waitForURL(/tab=reminders/);
    assert.ok(await seen(page, "Прострочено"));
    await page.click("text=✓ Виконано сьогодні");
    await page.waitForSelector("text=⚠️ Скоро");
  });
});

describe("Захист даних", () => {
  test("інший користувач отримує 404 на чуже авто (сторінка і API)", async () => {
    const ctxB = await browser.newContext();
    const pageB = await ctxB.newPage();
    await register(pageB, userB);
    const carId = carUrl.split("/").pop();

    const res = await pageB.goto(carUrl);
    assert.equal(res?.status(), 404);
    assert.equal((await pageB.goto(`${carUrl}/edit`))?.status(), 404);
    assert.equal((await pageB.request.get(`${BASE}/api/cars/${carId}`)).status(), 404);
    assert.equal((await pageB.request.get(`${BASE}/api/cars/${carId}/service.csv`)).status(), 404);
    await ctxB.close();
  });
});

describe("Профіль", () => {
  test("зміна імені відображається в меню", async () => {
    await page.goto(`${BASE}/profile`);
    await page.fill("#name", "Тест Змінений");
    await page.click(`button:has-text("Зберегти ім'я")`);
    await page.waitForSelector("text=Ім'я збережено");
    assert.match((await page.locator("header").textContent()) ?? "", /Тест Змінений/); // ім'я в шапці меню
  });

  test("невірний поточний пароль → помилка", async () => {
    await page.fill("#currentPassword", "Wrong1234");
    await page.fill("#newPassword", "Newpass123");
    await page.fill("#confirmPassword", "Newpass123");
    await page.click("button:has-text('Змінити пароль')");
    await page.waitForSelector("text=Невірний поточний пароль");
  });

  test("зміна пароля → вихід → вхід з новим паролем", async () => {
    await page.fill("#currentPassword", userA.password);
    await page.fill("#newPassword", "Newpass123");
    await page.fill("#confirmPassword", "Newpass123");
    await page.click("button:has-text('Змінити пароль')");
    await page.waitForSelector("text=Пароль змінено");

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.click("button:has-text('Вийти')");
    await page.waitForURL("**/login");
    await page.fill("#email", userA.email);
    await page.fill("#password", userA.password); // старий пароль
    await page.click("button:has-text('Увійти')");
    await page.waitForSelector("text=Невірний email або пароль");
    await page.fill("#password", "Newpass123");
    await page.click("button:has-text('Увійти')");
    await page.waitForURL("**/dashboard");
    await page.setViewportSize({ width: 360, height: 800 });
  });
});

describe("Видалення", () => {
  test("модальне вікно: «Скасувати» лишає запис, «Так, видалити» — видаляє", async () => {
    await page.goto(`${carUrl}?tab=expenses`);
    // перша видима кнопка «Видалити» — видалення авто в шапці, друга — витрати
    const del = () => page.locator("button:visible:has-text('Видалити')").nth(1);
    await del().click();
    await page.click("button:has-text('Скасувати')");
    assert.ok(await seen(page, "ОСЦПВ"));
    await del().click();
    await page.click("button:has-text('Так, видалити')");
    await page.waitForSelector("text=Інших витрат ще немає");
  });

  test("видалення авто (каскадно з усіма записами)", async () => {
    await page.goto(carUrl);
    await page.locator("button:visible:has-text('Видалити')").first().click();
    await page.click("button:has-text('Так, видалити')");
    await page.waitForURL("**/cars");
    assert.ok(await seen(page, "У вас ще немає авто"));
  });
});

describe("Демо-акаунт і адаптивність", () => {
  test("«Увійти як демо» → дашборд з даними; пароль змінити не можна", async () => {
    const demo = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
    await demo.goto(`${BASE}/login`);
    await demo.click("button:has-text('Увійти як демо')");
    await demo.waitForURL("**/dashboard");
    assert.ok(await seen(demo, "Найближче ТО"));
    await demo.goto(`${BASE}/profile`);
    assert.ok(await demo.isDisabled("#newPassword"));

    // Жодна ключова сторінка не має горизонтальної прокрутки на 360–1280 px
    for (const width of [360, 768, 1024, 1280]) {
      await demo.setViewportSize({ width, height: 900 });
      for (const path of ["/dashboard", "/cars", "/analytics", "/calculators", "/profile"]) {
        await demo.goto(`${BASE}${path}`);
        assert.equal(await overflow(demo), 0, `горизонтальний скрол: ${path} при ${width}px`);
      }
    }
    await demo.context().close();
  });

  test("у консолі браузера немає помилок", () => assert.deepEqual(consoleErrors, []));
});
