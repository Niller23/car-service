# Журнал розробки

## Етап 1. Створення проєкту і схема БД (15.12.2026)

**Що зроблено**
- Створено проєкт Next.js 16.5 (App Router, TypeScript, Tailwind CSS 4, ESLint) через `create-next-app`.
- Встановлено: `drizzle-orm`, `@neondatabase/serverless`, `jose`, `bcryptjs`, `zod`, `recharts`; для розробки — `drizzle-kit`, `dotenv`, `tsx`.
- Описано схему БД з 6 таблиць: `users`, `cars`, `service_records`, `fuel_records`, `expenses`, `reminders`.
- Налаштовано підключення до Neon і `drizzle.config.ts`.
- Створено `.env.example`; `.env.local` у `.gitignore`, `SESSION_SECRET` згенеровано через `openssl rand`.

**Файли:** `src/db/schema.ts`, `src/db/index.ts`, `src/lib/constants.ts`, `drizzle.config.ts`, `.env.example`.

**Рішення і чому**
- **id — `serial`** (1, 2, 3…), а не uuid: простіше читати і пояснювати. Захист від доступу до чужих даних забезпечує не «вгадуваність» id, а перевірка `user_id` у кожному запиті.
- **Категорії — текст + перевірка через zod**, а не pgEnum: список категорій лежить в одному файлі `constants.ts` разом з українськими назвами; щоб додати категорію, не потрібна міграція БД.
- **Гроші — `numeric(10,2)`**, а не float: числа з плаваючою комою дають похибки округлення (0.1 + 0.2 ≠ 0.3).
- **`onDelete: cascade`**: при видаленні авто автоматично видаляються всі його записи.
- **Драйвер neon-http**: кожен запит — окремий HTTP-виклик, не потрібно тримати постійне з'єднання, що добре для serverless (Vercel).

**Проблеми**
- У Next.js 16 файл `middleware.ts` перейменовано на `proxy.ts` — використовуємо нову назву (функціонал той самий).
- npm 11 блокує install-скрипти пакетів; для `esbuild` (потрібен drizzle-kit) дозволено вручну.
- Правило `.env*` у `.gitignore` ховало і `.env.example` — додано виняток.
