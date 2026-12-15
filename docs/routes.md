# Сторінки і Server Actions

## Сторінки

| Шлях | Доступ | Призначення |
|---|---|---|
| `/` | усі | Головна: опис сервісу, кнопки «Почати» і «Увійти як демо» |
| `/login` | гості | Вхід + кнопка «Увійти як демо» |
| `/register` | гості | Реєстрація |
| `/dashboard` | після входу | Огляд: авто, нагадування, витрати за місяць, останні записи |
| `/analytics` | після входу | Аналітика: підсумки, кругова/стовпчикова/лінійна діаграми, таблиця (`?car=all\|<id>&period=1\|3\|6\|12`) |
| `/calculators` | після входу | Калькулятори: витрата, вартість поїздки, запас ходу, вартість володіння |
| `/profile` | після входу | Профіль: зміна імені і пароля (у демо пароль змінити не можна) |
| `/cars` | після входу | Список авто користувача |
| `/cars/new` | після входу | Додавання авто |
| `/cars/[id]` | власник авто | Картка авто з вкладками: ТО, заправки, інші витрати, нагадування (`?tab=`) |
| `/cars/[id]/edit` | власник авто | Редагування авто |
| `/cars/[id]/service/new`, `/cars/[id]/service/[recordId]/edit` | власник | Додавання / редагування запису ТО |
| `/cars/[id]/fuel/new`, `/cars/[id]/fuel/[recordId]/edit` | власник | Додавання / редагування заправки |
| `/cars/[id]/expenses/new`, `/cars/[id]/expenses/[recordId]/edit` | власник | Додавання / редагування іншої витрати |
| `/cars/[id]/reminders/new`, `/cars/[id]/reminders/[recordId]/edit` | власник | Додавання / редагування нагадування |

Залогінених користувачів `/login` і `/register` перекидають на `/dashboard`; гостей захищені сторінки перекидають на `/login` (`src/proxy.ts`).

## Server Actions

| Файл | Функція | Що робить |
|---|---|---|
| `src/actions/auth.ts` | `register` | Валідація, перевірка унікальності email, хешування пароля, створення сесії |
| | `login` | Перевірка email/пароля, створення сесії |
| | `loginDemo` | Вхід у демо-акаунт |
| | `logout` | Видалення cookie сесії |
| `src/actions/profile.ts` | `updateProfile` | Зміна імені |
| | `changePassword` | Зміна пароля (перевірка поточного; заборонено для демо) |
| `src/actions/cars.ts` | `createCar` | Валідація і створення авто для поточного користувача |
| | `updateCar` | Оновлення авто (лише власного) |
| | `deleteCar` | Видалення авто з усіма записами (каскадно) |
| `src/actions/service.ts` | `createService`, `updateService`, `deleteService` | CRUD сервісної історії; оновлює пробіг авто |
| `src/actions/fuel.ts` | `createFuel`, `updateFuel`, `deleteFuel` | CRUD заправок; сума = літри × ціна (на сервері) |
| `src/actions/expenses.ts` | `createExpense`, `updateExpense`, `deleteExpense` | CRUD інших витрат |
| `src/actions/reminders.ts` | `createReminder`, `updateReminder`, `deleteReminder` | CRUD нагадувань |
| | `markReminderDone` | «Виконано сьогодні»: остання дата = сьогодні, пробіг = поточний пробіг авто |

## REST API (`src/app/api`)

Формат відповіді: `{ "data": … }` або `{ "error": "…", "details": … }`.

| Метод і шлях | Доступ | Що повертає | Коди |
|---|---|---|---|
| `GET /api` | усі | Перелік ендпоінтів | 200 |
| `GET /api/cars` | після входу | Список авто користувача | 200, 401 |
| `GET /api/cars/:id` | власник | Авто + записи ТО, заправки (з витратою по відрізках), витрати, нагадування (з `status`, `nextDate`, `nextMileage`, `kmLeft`, `daysLeft`) | 200, 401, 404 |
| `GET /api/cars/:id/service.csv` | власник | Сервісна історія у CSV (для Excel) | 200, 401, 404 |
| `GET /api/stats?car=all\|:id&period=1\|3\|6\|12` | після входу | Витрати за період (ТО/пальне/інші), пробіг, середня витрата, вартість володіння, витрати по місяцях | 200, 400, 401, 404 |
| `GET /api/calc/consumption?distance=&liters=&price=` | усі | л/100 км, км/л, грн/км | 200, 400 |
| `GET /api/calc/trip?distance=&consumption=&price=&people=` | усі | Літри, вартість, з людини | 200, 400 |
| `GET /api/calc/range?liters=&consumption=` | усі | Запас ходу, км | 200, 400 |

Приклад: `GET /api/calc/trip?distance=540&consumption=8.4&price=56.9&people=2` →
`{"data":{"input":{…},"result":{"liters":45.36,"cost":2580.98,"perPerson":1290.49}}}`
