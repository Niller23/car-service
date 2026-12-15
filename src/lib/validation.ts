// Схеми валідації форм (zod). Перевірка відбувається на сервері, тому її не можна обійти з браузера.
import { z } from "zod";
import { EXPENSE_CATEGORIES, FUEL_TYPES, SERVICE_CATEGORIES, type FuelType } from "./constants";
import { todayISO } from "./format";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Ім'я має містити щонайменше 2 символи").max(50, "Занадто довге ім'я"),
  email: z.string().trim().toLowerCase().pipe(z.email("Введіть коректний email")),
  password: z
    .string()
    .min(8, "Пароль має містити щонайменше 8 символів")
    .regex(/[A-Za-zА-Яа-яІіЇїЄєҐґ]/, "Пароль має містити хоча б одну літеру")
    .regex(/[0-9]/, "Пароль має містити хоча б одну цифру"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Введіть коректний email")),
  password: z.string().min(1, "Введіть пароль"),
});

// --- Допоміжні правила ---
// Необов'язковий текст: порожній рядок перетворюємо на null (у базі буде NULL)
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Не більше ${max} символів`)
    .transform((v) => (v === "" ? null : v));

// Обов'язкове число з форми. z.coerce.number("") дає 0, тому порожній рядок
// спершу перетворюємо на undefined — тоді zod покаже «Вкажіть ...», а не збереже 0.
// rules — додаткові правила для числа (ціле, мінімум, максимум)
type NumberSchema = ReturnType<typeof z.coerce.number>;
const requiredNumber = (msg: string, rules: (n: NumberSchema) => NumberSchema = (n) => n) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    rules(z.coerce.number({ error: msg })),
  );

const currentYear = new Date().getFullYear();

export const carSchema = z.object({
  make: z.string().trim().min(1, "Вкажіть марку").max(50),
  model: z.string().trim().min(1, "Вкажіть модель").max(50),
  year: requiredNumber("Вкажіть рік", (n) =>
    n
      .int("Рік має бути цілим числом")
      .min(1950, "Рік не раніше 1950")
      .max(currentYear + 1, `Рік не пізніше ${currentYear + 1}`),
  ),
  engine: optionalText(30),
  fuelType: z.enum(Object.keys(FUEL_TYPES) as [FuelType, ...FuelType[]], { error: "Оберіть тип пального" }),
  plate: optionalText(15).transform((v) => v?.toUpperCase() ?? null),
  vin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-HJ-NPR-Z0-9]{17}$/.test(v), "VIN — 17 символів (латиниця і цифри, без I, O, Q)")
    .transform((v) => (v === "" ? null : v)),
  currentMileage: requiredNumber("Вкажіть пробіг", (n) =>
    n.int("Пробіг має бути цілим числом").min(0, "Пробіг не може бути від'ємним").max(3_000_000, "Занадто великий пробіг"),
  ),
});

// Ключі об'єкта категорій як список для z.enum
const keysOf = (obj: object) => Object.keys(obj) as [string, ...string[]];

// Дата запису: формат YYYY-MM-DD, неіснуючі дати (31.02) відхиляються самим zod.
// Додатково — не раніше 1990 року і не в майбутньому (заправку чи ремонт не можна зробити «завтра»).
// Рядки YYYY-MM-DD можна порівнювати як текст — порядок збігається з порядком дат.
const dateField = z.iso
  .date({ error: "Вкажіть дату" })
  .refine((d) => d >= "1990-01-01", "Дата не раніше 1990 року")
  .refine((d) => d <= todayISO(), "Дата не може бути в майбутньому");
const mileageField = requiredNumber("Вкажіть пробіг", (n) =>
  n.int("Пробіг має бути цілим числом").min(0, "Пробіг не може бути від'ємним").max(3_000_000, "Занадто великий пробіг"),
);
const moneyField = (msg: string, min = 0) =>
  requiredNumber(msg, (n) =>
    n.min(min, min > 0 ? "Сума має бути більшою за 0" : "Сума не може бути від'ємною").max(10_000_000, "Занадто велика сума"),
  );
// Необов'язкове ціле додатне число (порожнє поле → null)
const optionalPositiveInt = (msg: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v > 0 && v <= 1_000_000), msg);

export const serviceSchema = z.object({
  date: dateField,
  mileage: mileageField,
  category: z.enum(keysOf(SERVICE_CATEGORIES), { error: "Оберіть категорію" }),
  title: z.string().trim().min(1, "Вкажіть, які роботи виконано").max(100),
  description: optionalText(1000),
  serviceStation: optionalText(100),
  cost: moneyField("Вкажіть вартість"),
});

export const fuelSchema = z.object({
  date: dateField,
  mileage: mileageField,
  liters: requiredNumber("Вкажіть літри", (n) => n.gt(0, "Літрів має бути більше 0").max(500, "Занадто багато літрів")),
  pricePerLiter: requiredNumber("Вкажіть ціну", (n) =>
    n.gt(0, "Ціна має бути більшою за 0").max(1000, "Занадто висока ціна"),
  ),
  // checkbox: якщо позначено — приходить "on", якщо ні — поля немає
  fullTank: z
    .string()
    .optional()
    .transform((v) => v === "on"),
  station: optionalText(100),
});

export const expenseSchema = z.object({
  date: dateField,
  category: z.enum(keysOf(EXPENSE_CATEGORIES), { error: "Оберіть категорію" }),
  amount: moneyField("Вкажіть суму", 0.01),
  note: optionalText(300),
});

export const reminderSchema = z
  .object({
    title: z.string().trim().min(1, "Вкажіть назву").max(100),
    category: z.enum(keysOf(SERVICE_CATEGORIES), { error: "Оберіть категорію" }),
    intervalKm: optionalPositiveInt("Інтервал у км — ціле число більше 0"),
    intervalMonths: optionalPositiveInt("Інтервал у місяцях — ціле число більше 0"),
    lastDoneMileage: mileageField,
    lastDoneDate: dateField,
  })
  // Потрібен хоча б один інтервал
  .refine((r) => r.intervalKm !== null || r.intervalMonths !== null, {
    message: "Вкажіть інтервал у км або в місяцях",
    path: ["intervalKm"],
  });

// Стан форми, який server action повертає клієнту:
// помилки по полях, загальне повідомлення і введені значення (щоб форма не очищалась при помилці)
export type FormState =
  | {
      errors?: Record<string, string[] | undefined>;
      message?: string;
      values?: Record<string, string>;
    }
  | undefined;

// Перетворює FormData на звичайний об'єкт рядків
export function formValues(formData: FormData) {
  const values: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string" && !k.startsWith("$")) values[k] = v;
  });
  return values;
}

// ---------- Параметри калькуляторів (з URL або форми) ----------
const positive = (name: string, max: number) =>
  z.coerce
    .number({ error: `Параметр ${name} має бути числом` })
    .gt(0, `Параметр ${name} має бути більшим за 0`)
    .max(max, `Параметр ${name} занадто великий`);

export const calcConsumptionSchema = z.object({
  distance: positive("distance", 100_000),
  liters: positive("liters", 10_000),
  price: positive("price", 1000).optional(),
});

export const calcTripSchema = z.object({
  distance: positive("distance", 100_000),
  consumption: positive("consumption", 100),
  price: positive("price", 1000),
  people: z.coerce.number().int().min(1).max(50).default(1),
});

export const calcRangeSchema = z.object({
  liters: positive("liters", 1000),
  consumption: positive("consumption", 100),
});

// ---------- Профіль ----------
export const profileSchema = z.object({
  name: z.string().trim().min(2, "Ім'я має містити щонайменше 2 символи").max(50, "Занадто довге ім'я"),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Введіть поточний пароль"),
    newPassword: registerSchema.shape.password, // ті самі правила, що й при реєстрації
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: "Паролі не збігаються", path: ["confirmPassword"] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: "Новий пароль має відрізнятися від поточного", path: ["newPassword"] });
