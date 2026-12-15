# Сторінки і Server Actions

## Сторінки

| Шлях | Доступ | Призначення |
|---|---|---|
| `/` | усі | Головна: опис сервісу, кнопки «Почати» і «Увійти як демо» |
| `/login` | гості | Вхід + кнопка «Увійти як демо» |
| `/register` | гості | Реєстрація |
| `/dashboard` | після входу | Огляд: авто, нагадування, витрати за місяць, останні записи |
| `/analytics` | після входу | Аналітика: підсумки, кругова/стовпчикова/лінійна діаграми, таблиця (`?car=all\|<id>&period=1\|3\|6\|12`) |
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
| `src/actions/cars.ts` | `createCar` | Валідація і створення авто для поточного користувача |
| | `updateCar` | Оновлення авто (лише власного) |
| | `deleteCar` | Видалення авто з усіма записами (каскадно) |
| `src/actions/service.ts` | `createService`, `updateService`, `deleteService` | CRUD сервісної історії; оновлює пробіг авто |
| `src/actions/fuel.ts` | `createFuel`, `updateFuel`, `deleteFuel` | CRUD заправок; сума = літри × ціна (на сервері) |
| `src/actions/expenses.ts` | `createExpense`, `updateExpense`, `deleteExpense` | CRUD інших витрат |
| `src/actions/reminders.ts` | `createReminder`, `updateReminder`, `deleteReminder` | CRUD нагадувань |
| | `markReminderDone` | «Виконано сьогодні»: остання дата = сьогодні, пробіг = поточний пробіг авто |
