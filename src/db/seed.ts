// Seed-скрипт: створює демо-акаунт demo@carservice.app / Demo1234! з даними за ~12 місяців.
// Запуск: npm run db:seed
// Скрипт можна запускати повторно: спершу видаляє старий демо-акаунт (каскадно з усіма даними).
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../lib/constants";

// Простий генератор псевдовипадкових чисел з фіксованим зерном —
// щоб при кожному запуску дані були однакові
let seed = 20261215;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const between = (min: number, max: number) => min + rand() * (max - min);
const round2 = (n: number) => Math.round(n * 100) / 100;

const TODAY = new Date();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const START = addDays(TODAY, -365);

type CarPlan = {
  car: {
    make: string;
    model: string;
    year: number;
    engine: string;
    fuelType: string;
    plate: string;
    vin: string;
  };
  startMileage: number;
  kmPerDay: [number, number]; // діапазон пробігу за день
  consumption: number; // базова витрата л/100 км
  tank: number; // об'єм бака, л
  stations: string[];
  service: { dayOffset: number; category: string; title: string; description?: string; station: string; cost: number }[];
};

const plans: CarPlan[] = [
  {
    car: {
      make: "Mercedes-Benz",
      model: "E270 CDI (W210) універсал",
      year: 2003,
      engine: "2.7 CDI",
      fuelType: "diesel",
      plate: "BC 2703 KE",
      vin: "WDB2102161A123456",
    },
    startMileage: 296_400,
    kmPerDay: [20, 70],
    consumption: 8.4,
    tank: 80,
    stations: ["WOG", "ОККО", "UPG", "SOCAR"],
    service: [
      { dayOffset: 18, category: "filters", title: "Заміна паливного фільтра", station: "СТО «Дизель-Сервіс»", cost: 1450 },
      { dayOffset: 52, category: "suspension", title: "Заміна сайлентблоків переднього важеля", description: "Стукіт спереду на нерівностях", station: "СТО «Ходова Плюс»", cost: 4200 },
      { dayOffset: 96, category: "tires", title: "Перевзування на літо", station: "Шиномонтаж «Колесо»", cost: 800 },
      { dayOffset: 130, category: "oil", title: "Заміна мастила і масляного фільтра", description: "Mobil 1 ESP 5W-30, 8 л + фільтр Mann", station: "СТО «Дизель-Сервіс»", cost: 3650 },
      { dayOffset: 175, category: "brakes", title: "Заміна передніх гальмівних колодок", description: "Колодки ATE", station: "СТО «Ходова Плюс»", cost: 2300 },
      { dayOffset: 236, category: "electrical", title: "Заміна акумулятора", description: "Varta Blue Dynamic 95 Ah", station: "Автомагазин «Акумулятор»", cost: 5400 },
      { dayOffset: 290, category: "engine", title: "Заміна свічок розжарювання", description: "Важкий холодний пуск", station: "СТО «Дизель-Сервіс»", cost: 2900 },
      { dayOffset: 306, category: "tires", title: "Перевзування на зиму", station: "Шиномонтаж «Колесо»", cost: 800 },
    ],
  },
  {
    car: {
      make: "Škoda",
      model: "Octavia A7",
      year: 2016,
      engine: "1.6 TDI",
      fuelType: "diesel",
      plate: "BC 1616 OA",
      vin: "TMBJG7NE0G0123456",
    },
    startMileage: 154_800,
    kmPerDay: [30, 95],
    consumption: 5.1,
    tank: 50,
    stations: ["WOG", "ОККО", "Shell"],
    service: [
      { dayOffset: 40, category: "oil", title: "Заміна мастила і фільтрів (ТО-15)", description: "Castrol Edge 5W-30 LL, масляний + повітряний фільтр", station: "Skoda Центр Львів", cost: 4850 },
      { dayOffset: 97, category: "tires", title: "Перевзування на літо", station: "Шиномонтаж «Колесо»", cost: 700 },
      { dayOffset: 148, category: "inspection", title: "Діагностика перед поїздкою", station: "Skoda Центр Львів", cost: 950 },
      { dayOffset: 214, category: "oil", title: "Заміна мастила і масляного фільтра", station: "СТО «Авто-Лайн»", cost: 3200 },
      { dayOffset: 255, category: "filters", title: "Заміна салонного фільтра", station: "СТО «Авто-Лайн»", cost: 650 },
      { dayOffset: 307, category: "tires", title: "Перевзування на зиму", station: "Шиномонтаж «Колесо»", cost: 700 },
    ],
  },
];

async function main() {
  // Імпортуємо базу після завантаження .env.local
  const { db } = await import("./index");
  const { users, cars, serviceRecords, fuelRecords, expenses, reminders } = await import("./schema");

  console.log("Видаляємо старий демо-акаунт…");
  await db.delete(users).where(eq(users.email, DEMO_EMAIL));

  const [user] = await db
    .insert(users)
    .values({ email: DEMO_EMAIL, name: "Демо Користувач", passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10) })
    .returning({ id: users.id });

  for (const plan of plans) {
    // --- Симуляція поїздок день за днем ---
    let mileage = plan.startMileage;
    let fuelLevel = plan.tank * 0.9; // літрів у баку
    const fuelRows: (typeof fuelRecords.$inferInsert)[] = [];
    const mileageByDay: number[] = [];

    for (let day = 0; day <= 365; day++) {
      const date = addDays(START, day);
      const month = date.getUTCMonth();
      // Не щодня їздимо: ~1 з 7 днів без поїздок
      const km = rand() < 0.14 ? 0 : Math.round(between(...plan.kmPerDay));
      // Взимку (листопад–лютий) витрата більша на ~10%
      const winter = month >= 10 || month <= 1 ? 1.1 : 1;
      const cons = plan.consumption * winter * between(0.93, 1.07);
      mileage += km;
      fuelLevel -= (km * cons) / 100;
      mileageByDay.push(mileage);

      // Коли в баку менше ~20% — заправляємось
      if (fuelLevel < plan.tank * between(0.12, 0.25)) {
        const full = rand() < 0.8; // 80% заправок — до повного бака
        const liters = full ? plan.tank - fuelLevel - between(0, 1.5) : between(20, 35);
        // Ціна дизелю повільно росте протягом року: ~52 → ~58 грн
        const price = round2(52 + (day / 365) * 6 + between(-0.6, 0.6));
        fuelRows.push({
          carId: 0, // заповнимо нижче
          date: iso(date),
          mileage,
          liters: round2(liters).toFixed(2),
          pricePerLiter: price.toFixed(2),
          totalCost: round2(round2(liters) * price).toFixed(2),
          fullTank: full,
          station: plan.stations[Math.floor(rand() * plan.stations.length)],
        });
        fuelLevel += liters;
      }
    }

    const [car] = await db
      .insert(cars)
      .values({ ...plan.car, userId: user.id, currentMileage: mileage })
      .returning({ id: cars.id });

    await db.insert(fuelRecords).values(fuelRows.map((r) => ({ ...r, carId: car.id })));

    await db.insert(serviceRecords).values(
      plan.service.map((s) => ({
        carId: car.id,
        date: iso(addDays(START, s.dayOffset)),
        mileage: mileageByDay[s.dayOffset],
        category: s.category,
        title: s.title,
        description: s.description ?? null,
        serviceStation: s.station,
        cost: s.cost.toFixed(2),
      })),
    );

    // --- Інші витрати ---
    const exp: (typeof expenses.$inferInsert)[] = [];
    const isMerc = plan.car.make.startsWith("Mercedes");
    exp.push({ carId: car.id, date: iso(addDays(START, 25)), category: "insurance", amount: isMerc ? "2350.00" : "2100.00", note: "Поліс ОСЦПВ на рік" });
    if (!isMerc) exp.push({ carId: car.id, date: iso(addDays(START, 60)), category: "insurance", amount: "14800.00", note: "КАСКО (часткове)" });
    // Дорожні збори: поїздка Шкодою за кордон (діагностика перед поїздкою — у сервісній історії)
    if (!isMerc) exp.push({ carId: car.id, date: iso(addDays(START, 152)), category: "tax", amount: "1150.00", note: "Віньєтка на автобани (Чехія, 30 днів)" });
    exp.push({ carId: car.id, date: iso(addDays(START, 120)), category: "parts", amount: isMerc ? "1850.00" : "420.00", note: isMerc ? "Щітки склоочисника Bosch + лампи" : "Омивач і лампа" });
    // Мийка приблизно раз на місяць, паркування кілька разів на місяць
    for (let m = 0; m < 12; m++) {
      exp.push({ carId: car.id, date: iso(addDays(START, m * 30 + Math.floor(between(3, 27)))), category: "wash", amount: (isMerc ? between(250, 400) : between(200, 350)).toFixed(2), note: rand() < 0.5 ? "Безконтактна мийка" : null });
      const parks = Math.floor(between(1, 4));
      for (let p = 0; p < parks; p++) {
        exp.push({ carId: car.id, date: iso(addDays(START, m * 30 + Math.floor(between(0, 29)))), category: "parking", amount: (Math.round(between(2, 8)) * 20).toFixed(2), note: rand() < 0.5 ? "Центр міста" : null });
      }
    }
    await db.insert(expenses).values(exp.map((e) => ({ ...e, note: e.note || null })));

    // --- Нагадування (різні статуси для демонстрації) ---
    const lastOil = plan.service.filter((s) => s.category === "oil").at(-1)!;
    const reminderRows: Omit<typeof reminders.$inferInsert, "carId">[] = isMerc
      ? [
          // Мастило: 10 000 км / 12 міс. від останньої заміни
          { title: "Заміна мастила", category: "oil", intervalKm: 10_000, intervalMonths: 12, lastDoneMileage: mileageByDay[lastOil.dayOffset], lastDoneDate: iso(addDays(START, lastOil.dayOffset)) },
          // Техогляд — щороку, останній ~355 днів тому → «скоро»
          { title: "Техогляд", category: "inspection", intervalKm: null, intervalMonths: 12, lastDoneMileage: plan.startMileage, lastDoneDate: iso(addDays(TODAY, -355)) },
          // Гальмівна рідина — раз на 2 роки, давно не мінялась → «прострочено»
          { title: "Заміна гальмівної рідини", category: "brakes", intervalKm: null, intervalMonths: 24, lastDoneMileage: 268_000, lastDoneDate: iso(addDays(TODAY, -800)) },
          // Повітряний фільтр: до заміни ~600 км → «скоро»
          { title: "Заміна повітряного фільтра", category: "filters", intervalKm: 20_000, intervalMonths: null, lastDoneMileage: mileage - 19_400, lastDoneDate: iso(addDays(TODAY, -330)) },
        ]
      : [
          { title: "Заміна мастила (Long Life)", category: "oil", intervalKm: 15_000, intervalMonths: 12, lastDoneMileage: mileageByDay[lastOil.dayOffset], lastDoneDate: iso(addDays(START, lastOil.dayOffset)) },
          // ГРМ — 180 000 км; до заміни ще ~5 000 км → «ок»
          { title: "Заміна ременя ГРМ і помпи", category: "engine", intervalKm: 180_000, intervalMonths: null, lastDoneMileage: 0, lastDoneDate: "2016-03-01" },
          { title: "Заміна салонного фільтра", category: "filters", intervalKm: 15_000, intervalMonths: 12, lastDoneMileage: mileageByDay[255], lastDoneDate: iso(addDays(START, 255)) },
        ];
    await db.insert(reminders).values(reminderRows.map((r) => ({ ...r, carId: car.id })));

    console.log(`✓ ${plan.car.make} ${plan.car.model}: пробіг ${mileage} км, заправок ${fuelRows.length}, ТО ${plan.service.length}, витрат ${exp.length}`);
  }

  console.log(`Готово! Вхід: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
