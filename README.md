# АвтоЖурнал

Вебзастосунок для обліку технічного обслуговування та витрат на автомобіль.
Курсова робота, ЛНУ ім. Івана Франка, 2026.

**Онлайн: https://avtozhurnal.vercel.app**

<img src="docs/qr-avtozhurnal.png" width="160" alt="QR-код на сайт">

**Демо-акаунт:** `demo@carservice.app` / `Demo1234!` (або кнопка «Увійти як демо»).

## Можливості

- Реєстрація і вхід (bcrypt + JWT у httpOnly cookie)
- Кілька авто на акаунт
- Сервісна історія (ТО і ремонти) з фільтром за категорією і періодом
- Заправки з автоматичним розрахунком витрати л/100 км (метод «від повного до повного»)
- Інші витрати: страховка, збори, мийка, паркування, запчастини
- Нагадування про ТО за км та/або місяцями зі статусами ✅ / ⚠️ / ❌
- Дашборд і аналітика з графіками (структура витрат, витрати по місяцях, витрата пального)
- Калькулятори: витрата, вартість поїздки, запас ходу, вартість володіння
- REST API (`/api`)
- Профіль: зміна імені і пароля
- Експорт сервісної історії в CSV
- Адаптивний інтерфейс (від 360 px)
- Автоматичні тести: 42 unit + 19 e2e

## Стек

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · PostgreSQL (Neon) · Drizzle ORM · zod · Recharts · Vercel

## Запуск локально

```bash
npm install
cp .env.example .env.local   # вписати DATABASE_URL і SESSION_SECRET
npm run db:push               # створити таблиці
npm run db:seed               # демо-акаунт з даними
npm run dev
```

Тести:

```bash
npm test                                          # 42 unit-тести (формули, валідація)
BASE_URL=http://localhost:3000 npm run test:e2e   # 19 e2e-тестів у Chrome
```

`SESSION_SECRET` можна згенерувати: `openssl rand -base64 48`.

## Документація

- [docs/database.md](docs/database.md) — схема БД, ER-діаграма
- [docs/routes.md](docs/routes.md) — сторінки, Server Actions, REST API
- [docs/progress.md](docs/progress.md) — журнал розробки і рішення
- [docs/testing.md](docs/testing.md) — тест-кейси
- [docs/defense-cheatsheet.md](docs/defense-cheatsheet.md) — шпаргалка до захисту
