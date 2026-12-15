// Загальні константи застосунку. Списки категорій тримаємо тут в одному місці:
// їх використовують і форми (випадаючі списки), і zod-валідація.

export const CURRENCY = "грн";

export const FUEL_TYPES = {
  petrol: "Бензин",
  diesel: "Дизель",
  lpg: "Газ",
  hybrid: "Гібрид",
  electric: "Електро",
} as const;

export const SERVICE_CATEGORIES = {
  oil: "Заміна мастила",
  filters: "Фільтри",
  brakes: "Гальма",
  tires: "Шини",
  suspension: "Ходова",
  engine: "Двигун",
  electrical: "Електрика",
  inspection: "Техогляд",
  other: "Інше",
} as const;

export const EXPENSE_CATEGORIES = {
  insurance: "Страховка",
  tax: "Податок / збори",
  wash: "Мийка",
  parking: "Паркування",
  parts: "Запчастини",
  other: "Інше",
} as const;

export type FuelType = keyof typeof FUEL_TYPES;
export type ServiceCategory = keyof typeof SERVICE_CATEGORIES;
export type ExpenseCategory = keyof typeof EXPENSE_CATEGORIES;

// Демо-акаунт для комісії (створюється seed-скриптом)
export const DEMO_EMAIL = "demo@carservice.app";
export const DEMO_PASSWORD = "Demo1234!";
