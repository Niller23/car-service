// Схеми валідації форм (zod). Перевірка відбувається на сервері, тому її не можна обійти з браузера.
import { z } from "zod";
import { FUEL_TYPES, type FuelType } from "./constants";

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

const currentYear = new Date().getFullYear();

export const carSchema = z.object({
  make: z.string().trim().min(1, "Вкажіть марку").max(50),
  model: z.string().trim().min(1, "Вкажіть модель").max(50),
  year: z.coerce
    .number({ error: "Вкажіть рік" })
    .int("Рік має бути цілим числом")
    .min(1950, "Рік не раніше 1950")
    .max(currentYear + 1, `Рік не пізніше ${currentYear + 1}`),
  engine: optionalText(30),
  fuelType: z.enum(Object.keys(FUEL_TYPES) as [FuelType, ...FuelType[]], { error: "Оберіть тип пального" }),
  plate: optionalText(15).transform((v) => v?.toUpperCase() ?? null),
  vin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-HJ-NPR-Z0-9]{17}$/.test(v), "VIN — 17 символів (латиниця і цифри, без I, O, Q)")
    .transform((v) => (v === "" ? null : v)),
  currentMileage: z.coerce
    .number({ error: "Вкажіть пробіг" })
    .int("Пробіг має бути цілим числом")
    .min(0, "Пробіг не може бути від'ємним")
    .max(3_000_000, "Занадто великий пробіг"),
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
