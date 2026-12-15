// Схема бази даних (Drizzle ORM). З цього файлу drizzle-kit створює таблиці в PostgreSQL.
// Правила: id — serial (автоінкремент), гроші — numeric(10,2), літри — numeric(8,2).
// Видалення користувача/авто каскадно видаляє всі пов'язані записи (onDelete: "cascade").

import {
  pgTable,
  serial,
  integer,
  text,
  numeric,
  boolean,
  date,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const cars = pgTable("cars", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  make: text("make").notNull(), // марка
  model: text("model").notNull(),
  year: integer("year").notNull(),
  engine: text("engine"), // напр. "2.7 CDI"
  fuelType: text("fuel_type").notNull(), // ключ з FUEL_TYPES
  plate: text("plate"), // держномер
  vin: text("vin"),
  currentMileage: integer("current_mileage").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const serviceRecords = pgTable("service_records", {
  id: serial("id").primaryKey(),
  carId: integer("car_id")
    .notNull()
    .references(() => cars.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  mileage: integer("mileage").notNull(),
  category: text("category").notNull(), // ключ з SERVICE_CATEGORIES
  title: text("title").notNull(),
  description: text("description"),
  serviceStation: text("service_station"), // СТО
  cost: numeric("cost", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const fuelRecords = pgTable("fuel_records", {
  id: serial("id").primaryKey(),
  carId: integer("car_id")
    .notNull()
    .references(() => cars.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  mileage: integer("mileage").notNull(),
  liters: numeric("liters", { precision: 8, scale: 2 }).notNull(),
  pricePerLiter: numeric("price_per_liter", { precision: 10, scale: 2 }).notNull(),
  totalCost: numeric("total_cost", { precision: 10, scale: 2 }).notNull(), // = liters * pricePerLiter
  fullTank: boolean("full_tank").notNull().default(true),
  station: text("station"), // АЗС
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  carId: integer("car_id")
    .notNull()
    .references(() => cars.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  category: text("category").notNull(), // ключ з EXPENSE_CATEGORIES
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reminders = pgTable("reminders", {
  id: serial("id").primaryKey(),
  carId: integer("car_id")
    .notNull()
    .references(() => cars.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").notNull(), // ключ з SERVICE_CATEGORIES
  intervalKm: integer("interval_km"), // може бути null, якщо інтервал лише в місяцях
  intervalMonths: integer("interval_months"),
  lastDoneMileage: integer("last_done_mileage").notNull(),
  lastDoneDate: date("last_done_date").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
