# MiniShop

**Мини-интернет-магазин с каталогом, корзиной, заказами и админ-панелью.** Покупатель выбирает товары, оформляет заказ и следит за его статусом, администратор управляет ассортиментом и заказами.

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2-764abc?logo=redux&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?logo=postgresql&logoColor=white)

<!-- Скриншоты: положите файлы в docs/ и раскомментируйте
![Каталог](docs/catalog.png)
![Корзина](docs/cart.png)
![Админка](docs/admin.png)
-->

## О проекте

MiniShop повторяет основные сценарии настоящего интернет-магазина:

- **Покупатель:** каталог с поиском, фильтром по категории и цене, сортировкой и пагинацией; страница товара; корзина, которая сохраняется между визитами; оформление заказа; список своих заказов, оплата и отмена.
- **Администратор:** добавление, редактирование и удаление товаров, управление остатками, просмотр всех заказов и смена их статусов.

Оплата в учебной версии имитируется кнопкой «Оплатить»: заказ переходит из статуса «Ожидает оплаты» в «Оплачен».

## Технологии

| Слой | Инструменты |
|---|---|
| Клиент | React 18, TypeScript, Redux Toolkit, React Router, Axios, CSS Modules, Vite |
| Сервер | Node.js, Express, `pg` (PostgreSQL), JWT, bcrypt, CORS |
| База данных | PostgreSQL |

## Особенности реализации

- **Роли и права.** Покупатель и администратор различаются ролью в JWT. Админские маршруты закрыты `adminOnly`-мидлвэром на сервере и `ProtectedRoute` на клиенте. Роль `admin` нельзя получить через регистрацию.
- **Безопасное оформление заказа.** Цены и остатки берутся из базы, а не от клиента. Сумма заказа считается на сервере.
- **Транзакции и блокировки.** Заказ, его позиции и списание остатков выполняются в одной транзакции. `SELECT ... FOR UPDATE` не даёт двум покупателям купить последний экземпляр одновременно. Ограничение `CHECK (stock >= 0)` страхует от отрицательных остатков на уровне базы.
- **Возврат на склад.** При отмене заказа товары возвращаются в остаток в той же транзакции.
- **Снимок заказа.** Название и цена копируются в позицию заказа, поэтому изменение или удаление товара не портит историю.
- **Мягкое удаление.** Удалённый товар скрывается из каталога (`is_active = false`), а старые заказы остаются целыми.
- **Корзина без входа.** Состояние корзины живёт в Redux и синхронизируется с `localStorage`. Войти нужно только при оформлении, после входа пользователя вернут на нужную страницу.
- **Фильтры и пагинация на сервере.** Поиск `ILIKE`, диапазон цен, сортировка, `LIMIT/OFFSET`. Параметры запроса собираются безопасно, через плейсхолдеры.
- **Типизированное состояние.** Redux Toolkit с `createAsyncThunk`, типизированные хуки.

## Быстрый старт

### Требования

- Node.js 18 или новее
- PostgreSQL 14 или новее

### 1. База данных

```bash
createdb -U postgres minishop
```

### 2. Сервер

```bash
cd server
npm install
cp .env.example .env     # заполните значения, см. таблицу ниже
npm run db:init          # создаёт таблицы
npm run db:seed          # добавляет тестовые товары и пользователей
npm run dev              # http://localhost:5001
```

| Переменная | Описание | Пример |
|---|---|---|
| `PORT` | Порт API | `5001` |
| `DATABASE_URL` | Строка подключения к PostgreSQL | `postgres://postgres:password@localhost:5432/minishop` |
| `JWT_SECRET` | Секрет для подписи токенов | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLIENT_ORIGIN` | Адрес клиента для CORS | `http://localhost:5173` |

> **macOS:** порт 5000 по умолчанию занят службой AirPlay Receiver, поэтому проект использует 5001.

### 3. Клиент

```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

В режиме разработки Vite проксирует `/api` на сервер (порт 5001, см. `client/vite.config.ts`).

### Тестовые аккаунты

После `npm run db:seed`:

| Роль | Email | Пароль |
|---|---|---|
| Администратор | `admin@shop.local` | `admin123` |
| Покупатель | `user@shop.local` | `user123` |

Эти данные нужны только для локальной разработки. Перед публичным деплоем смените пароль администратора.

## API

Маршруты, отмеченные 🔒, требуют заголовок `Authorization: Bearer <token>`, 👑 доступны только администратору.

| Метод | Маршрут | Описание |
|---|---|---|
| `POST` | `/api/auth/register` | Регистрация |
| `POST` | `/api/auth/login` | Вход |
| `GET` | `/api/auth/me` 🔒 | Текущий пользователь |
| `GET` | `/api/categories` | Список категорий |
| `GET` | `/api/products` | Каталог: `q`, `categoryId`, `minPrice`, `maxPrice`, `sort`, `page`, `limit` |
| `GET` | `/api/products/:id` | Карточка товара |
| `POST` | `/api/products` 👑 | Создать товар |
| `PUT` | `/api/products/:id` 👑 | Изменить товар |
| `DELETE` | `/api/products/:id` 👑 | Убрать товар из каталога |
| `POST` | `/api/orders` 🔒 | Оформить заказ |
| `GET` | `/api/orders/my` 🔒 | Мои заказы |
| `POST` | `/api/orders/:id/pay` 🔒 | Оплатить свой заказ (имитация) |
| `POST` | `/api/orders/:id/cancel` 🔒 | Отменить свой неоплаченный заказ |
| `GET` | `/api/orders/admin/all` 👑 | Все заказы, фильтр `status` |
| `PATCH` | `/api/orders/:id/status` 👑 | Сменить статус заказа |

## Структура проекта

```
minishop/
├── client/
│   └── src/
│       ├── api/            # Axios-инстанс с JWT-интерцептором
│       ├── store/          # Redux Toolkit: auth, catalog, cart, orders
│       ├── pages/          # Каталог, товар, корзина, оформление, заказы, вход, админка
│       ├── components/     # Layout, карточка товара, фильтры, форма товара, карточка заказа
│       └── utils/          # Форматирование денег и дат, подписи статусов
└── server/
    ├── db/schema.sql       # Схема базы данных
    └── src/
        ├── routes/         # auth, categories, products, orders
        ├── middleware/     # Проверка JWT и роли
        ├── seed.js         # Тестовые данные
        └── initDb.js       # Применение схемы
```

## Деплой

- **Сервер и база:** [Render](https://render.com) (Web Service + PostgreSQL). Build Command: `npm install && npm run db:init && npm run db:seed`, Start Command: `npm start`, Root Directory: `server`. Переменные окружения те же, что в таблице выше.
- **Клиент:** [Vercel](https://vercel.com), Root Directory: `client`, переменная `VITE_API_URL` с адресом API.
- После деплоя укажите адрес клиента в `CLIENT_ORIGIN` на сервере.

## Планы развития

- [ ] Реальная оплата через Stripe (тестовый режим)
- [ ] Загрузка изображений товаров
- [ ] Отзывы и рейтинг товаров
- [ ] Автотесты (Vitest, Supertest)
- [ ] Статистика продаж в админке

## Автор

Pet-проект для портфолио. GitHub: [Ilyasov-R](https://github.com/Ilyasov-R)
