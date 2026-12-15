// Схеми валідації форм (zod). Перевірка відбувається на сервері, тому її не можна обійти з браузера.
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Ім'я має містити щонайменше 2 символи").max(50, "Занадто довге ім'я"),
  email: z.string().trim().toLowerCase().email("Введіть коректний email"),
  password: z
    .string()
    .min(8, "Пароль має містити щонайменше 8 символів")
    .regex(/[A-Za-zА-Яа-яІіЇїЄєҐґ]/, "Пароль має містити хоча б одну літеру")
    .regex(/[0-9]/, "Пароль має містити хоча б одну цифру"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Введіть коректний email"),
  password: z.string().min(1, "Введіть пароль"),
});

// Стан форми, який server action повертає клієнту (помилки по полях + загальне повідомлення)
export type FormState =
  | {
      errors?: Record<string, string[] | undefined>;
      message?: string;
    }
  | undefined;
