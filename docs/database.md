# База даних

СУБД — PostgreSQL (сервіс Neon, регіон AWS eu-central-1, Франкфурт). Схема описана в коді (`src/db/schema.ts`) за допомогою Drizzle ORM і застосовується до бази командою `npm run db:push`.

## ER-діаграма

```mermaid
erDiagram
    users ||--o{ cars : "має"
    cars ||--o{ service_records : "має"
    cars ||--o{ fuel_records : "має"
    cars ||--o{ expenses : "має"
    cars ||--o{ reminders : "має"

    users {
        serial id PK
        text email UK
        text name
        text password_hash
        timestamp created_at
    }
    cars {
        serial id PK
        integer user_id FK
        text make
        text model
        integer year
        text engine
        text fuel_type
        text plate
        text vin
        integer current_mileage
        timestamp created_at
    }
    service_records {
        serial id PK
        integer car_id FK
        date date
        integer mileage
        text category
        text title
        text description
        text service_station
        numeric cost
        timestamp created_at
    }
    fuel_records {
        serial id PK
        integer car_id FK
        date date
        integer mileage
        numeric liters
        numeric price_per_liter
        numeric total_cost
        boolean full_tank
        text station
        timestamp created_at
    }
    expenses {
        serial id PK
        integer car_id FK
        date date
        text category
        numeric amount
        text note
        timestamp created_at
    }
    reminders {
        serial id PK
        integer car_id FK
        text title
        text category
        integer interval_km
        integer interval_months
        integer last_done_mileage
        date last_done_date
        boolean is_active
        timestamp created_at
    }
```

## Таблиці

| Таблиця | Призначення | Зв'язок |
|---|---|---|
| `users` | Користувачі: email (унікальний), ім'я, хеш пароля (bcrypt) | — |
| `cars` | Автомобілі користувача | `user_id → users.id`, каскадне видалення |
| `service_records` | Сервісна історія: ТО і ремонти | `car_id → cars.id`, каскадне видалення |
| `fuel_records` | Заправки; `total_cost = liters × price_per_liter` | `car_id → cars.id`, каскадне видалення |
| `expenses` | Інші витрати (страховка, податок, мийка…) | `car_id → cars.id`, каскадне видалення |
| `reminders` | Нагадування про ТО з інтервалом у км та/або місяцях | `car_id → cars.id`, каскадне видалення |

Зв'язки — «один до багатьох»: один користувач має багато авто, одне авто має багато записів кожного типу.

## Типи даних

- `serial` — ціле число з автоінкрементом (первинний ключ).
- `numeric(10,2)` — гроші (точне десяткове число, без похибок float); `numeric(8,2)` — літри.
- `date` — дата без часу (дата ТО, заправки); `timestamp` — момент створення запису.
- Категорії (`fuel_type`, `category`) зберігаються як текстовий ключ (напр. `oil`, `diesel`). Допустимі значення і українські назви — у `src/lib/constants.ts`, перевірка — через zod перед записом.

## Безпека даних

Таблиці `service_records`, `fuel_records`, `expenses`, `reminders` не містять `user_id` напряму. Тому кожен запит до них робиться через join з `cars` з умовою `cars.user_id = <id поточного користувача>`. Так користувач не може побачити чи змінити чужий запис, навіть якщо підставить чужий id в URL.
