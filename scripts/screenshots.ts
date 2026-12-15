// Скриншоти для розділу 6 «Демонстрація» (рис. 6.1–6.21).
// Запуск: npx tsx scripts/screenshots.ts   (потрібен встановлений Google Chrome)
// Адреса за замовчуванням — продакшн; можна змінити: BASE_URL=http://localhost:3001 npx tsx scripts/screenshots.ts
// Демо-дані НЕ змінюються: скрипт лише відкриває сторінки, форму запису ТО не відправляє,
// а у вікні видалення натискає «Скасувати». Для рис. 6.4 створюється тимчасовий користувач і потім видаляється.
import { mkdirSync } from "node:fs";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";

config({ path: ".env.local", quiet: true });

const BASE = process.env.BASE_URL ?? "https://avtozhurnal.vercel.app";
const OUT = "docs/screenshots";
const tempEmail = `shot-${Date.now()}@test.local`;

const desktop = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 };
const mobile = { viewport: { width: 360, height: 800 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

async function shot(page: Page, name: string, fullPage = false) {
  await page.waitForLoadState("load");
  // networkidle може не настати (Next.js підвантажує посилання у фоні), тому чекаємо максимум 5 с
  await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(1200); // анімація графіків Recharts
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  console.log("✓", name);
}

// Chrome показує JSON сирим рядком; робимо відступи, щоб на рисунку його було легко читати
async function prettyJson(page: Page) {
  await page.evaluate(() => {
    const text = document.body.innerText;
    document.body.innerHTML = "";
    const pre = document.createElement("pre");
    pre.textContent = JSON.stringify(JSON.parse(text), null, 2);
    pre.style.cssText = "font: 15px/1.5 Menlo, monospace; margin: 24px; white-space: pre-wrap;";
    document.body.appendChild(pre);
  });
}

async function loginDemo(ctx: BrowserContext) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.click("button:has-text('Увійти як демо')");
  await page.waitForURL("**/dashboard");
  return page;
}

async function mercedesUrl(page: Page) {
  await page.goto(`${BASE}/cars`);
  await page.locator("a:visible:has-text('Mercedes')").first().click();
  await page.waitForURL(/\/cars\/\d+/);
  return page.url().split("?")[0];
}

async function main() {
let browser: Browser | undefined;
try {
  mkdirSync(OUT, { recursive: true });
  browser = await chromium.launch({ channel: "chrome" });

  // ---------- Без входу (1–4, 17) ----------
  const guest = await browser.newContext(desktop);
  const g = await guest.newPage();

  await g.goto(`${BASE}/`);
  await shot(g, "01-golovna");

  await g.goto(`${BASE}/register`);
  await g.fill("#name", "Назар");
  await g.fill("#email", "nazar@example.com");
  await g.fill("#password", "123");
  await g.click("button:has-text('Створити акаунт')");
  await g.locator(".field-error").first().waitFor();
  await shot(g, "02-reiestratsiia-pomylky");

  await g.goto(`${BASE}/login`);
  await shot(g, "03-vkhid");

  // Тимчасовий новий користувач → порожній стан
  await g.goto(`${BASE}/register`);
  await g.fill("#name", "Новий користувач");
  await g.fill("#email", tempEmail);
  await g.fill("#password", "Shot12345");
  await g.click("button:has-text('Створити акаунт')");
  await g.waitForURL("**/dashboard");
  await g.goto(`${BASE}/cars`);
  await shot(g, "04-porozhnii-stan");
  await guest.close();

  // ---------- Демо, десктоп (5–16) ----------
  const demoCtx = await browser.newContext(desktop);
  const d = await loginDemo(demoCtx);
  await shot(d, "05-dashbord", true);

  await d.goto(`${BASE}/cars`);
  await shot(d, "06-spysok-avto", true);

  const merc = await mercedesUrl(d);
  await d.goto(`${merc}?tab=service`);
  await shot(d, "07-servisna-istoriia", true);

  await d.selectOption("#category", "tires");
  await d.click("button:has-text('Застосувати')");
  await d.waitForURL(/category=tires/);
  await shot(d, "08-filtr-shyny", true);

  await d.goto(`${merc}?tab=service`);
  await d.click("a:has-text('+ Додати запис')");
  await d.waitForURL(/\/service\/new/);
  await shot(d, "09-dodavannia-to"); // форму не відправляємо

  await d.goto(`${merc}?tab=fuel`);
  await shot(d, "10-zapravky", true);

  await d.goto(`${merc}?tab=reminders`);
  await shot(d, "11-nahaduvannia", true);

  // Модальне вікно: перша видима «Видалити» — це видалення авто, друга — запис ТО
  await d.goto(`${merc}?tab=service`);
  await d.locator("button:visible:has-text('Видалити')").nth(1).click();
  await d.locator("[role=dialog]").waitFor();
  await shot(d, "12-pidtverdzhennia-vydalennia");
  await d.click("[role=dialog] button:has-text('Скасувати')"); // нічого не видаляємо

  await d.goto(`${BASE}/analytics?car=all&period=12`);
  await shot(d, "13-analityka", true);

  const mercId = merc.split("/").pop();
  await d.goto(`${BASE}/analytics?car=${mercId}&period=3`);
  await shot(d, "14-analityka-mercedes", true);

  await d.goto(`${BASE}/calculators`);
  await shot(d, "15-kalkuliatory", true);

  await d.goto(`${BASE}/api/calc/trip?distance=540&consumption=8.4&price=56.9&people=2`);
  await prettyJson(d);
  await shot(d, "16-rest-api");

  // Окремий контекст без cookie = «вікно інкогніто»
  const incognito = await browser.newContext(desktop);
  const i = await incognito.newPage();
  const res = await i.goto(`${BASE}/api/cars`);
  console.log("  /api/cars без входу →", res?.status());
  await prettyJson(i);
  await shot(i, "17-api-bez-vkhodu");
  await incognito.close();
  await demoCtx.close();

  // ---------- Демо, телефон 360 px (18–21) ----------
  const mobCtx = await browser.newContext(mobile);
  const m = await loginDemo(mobCtx);

  await m.click("button[aria-label='Меню']");
  await m.waitForTimeout(300);
  await shot(m, "18-mobilne-menyu");

  const mercM = await mercedesUrl(m);
  await m.goto(`${mercM}?tab=fuel`);
  await shot(m, "19-mobilna-zapravky", true);

  await m.goto(`${BASE}/dashboard`);
  await shot(m, "20-mobilnyi-dashbord", true);

  await m.goto(`${BASE}/analytics?car=all&period=12`);
  await shot(m, "21-mobilna-analityka", true);
  await mobCtx.close();
} finally {
  await browser?.close();
  // Прибираємо тимчасового користувача з рис. 6.4
  if (process.env.DATABASE_URL) {
    const sql = neon(process.env.DATABASE_URL);
    await sql`delete from users where email = ${tempEmail}`;
    console.log("тимчасового користувача видалено");
  }
}
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
