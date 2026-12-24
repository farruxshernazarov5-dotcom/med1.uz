# Click MiniApp — Developer Guide

Полное руководство по интеграции мини-аппа в Click SuperApp: от получения параметров из WebView до создания заказов через Backend API.

## 1. Обзор архитектуры

```
┌─────────────────────────────────────────────┐
│              Click SuperApp                 │
│                                             │
│   ┌─────────────────────────────────────┐   │
│   │           WebView                   │   │
│   │                                     │   │
│   │  headers:                           │   │
│   │    X-Click-Web-Session: <uuid>      │   │
│   │    accept-platform: ios|android     │   │
│   │    accept-theme: light|dark         │   │
│   │    Accept-Language: ru|uz|en        │   │
│   │                                     │   │
│   │         [ Ваш MiniApp ]             │   │
│   └──────────────┬──────────────────────┘   │
└──────────────────│──────────────────────────┘
                   │ HTTP запросы
                   ▼
┌─────────────────────────────────────────────┐
│           Ваш Backend сервер                │
│                                             │
│  Headers каждого запроса:                   │
│    X-Miniapp-Api-Key: <ваш ключ>            │
│    X-Click-Web-Session: <uuid из WebView>   │
└──────────────────┬──────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────┐
│         Click MiniApps API                  │
│                                             │
│  Production: one-platform.click.uz          │
└─────────────────────────────────────────────┘
```

**Два ключевых элемента интеграции:**

| Элемент               | Откуда берётся                 | Для чего                    |
| --------------------- | ------------------------------ | --------------------------- |
| `X-Miniapp-Api-Key`   | Выдаётся Click при подключении | Идентифицирует ваш MiniApp  |
| `X-Click-Web-Session` | Приходит в headers от WebView  | Идентифицирует пользователя |

---

## 2. Frontend: Инициализация из WebView

При открытии мини-аппа Click SuperApp передаёт параметры через HTTP-заголовки входящего запроса. Используйте их для настройки UI под пользователя.

### Входящие headers

```http
web-session: 9719f458-de27-4784-96fb-1eec1fb03352
accept-platform: ios
accept-theme: light
Accept-Language: en
```

### Описание параметров

| Header            | Значения           | Описание                                                            |
| ----------------- | ------------------ | ------------------------------------------------------------------- |
| `web-session`     | UUID               | Сессия пользователя. Передавать на бэкенд как `X-Click-Web-Session` |
| `accept-platform` | `ios` / `android`  | Платформа устройства                                                |
| `accept-theme`    | `light` / `dark`   | Тема оформления Click SuperApp                                      |
| `Accept-Language` | `en` / `ru` / `uz` | Язык интерфейса пользователя                                        |

### Пример: чтение headers на сервере (Node.js / Express)

```js
app.get('/', (req, res) => {
  const session = req.headers['web-session'];
  const platform = req.headers['accept-platform']; // 'ios' | 'android'
  const theme = req.headers['accept-theme']; // 'light' | 'dark'
  const lang = req.headers['accept-language']; // 'en' | 'ru' | 'uz'

  // Сохраните session — она нужна для всех backend-запросов
  res.render('index', { session, platform, theme, lang });
});
```

### Пример: чтение headers (Python / FastAPI)

```python
from fastapi import FastAPI, Request

app = FastAPI()

@app.get("/")
async def root(request: Request):
    session  = request.headers.get("web-session")
    platform = request.headers.get("accept-platform")
    theme    = request.headers.get("accept-theme")
    lang     = request.headers.get("accept-language")

    return {"session": session, "platform": platform, "theme": theme, "lang": lang}
```

### Передача session на фронтенд

Чтобы фронтенд мог использовать `web-session` в последующих запросах, передайте её при рендере страницы:

```html
<!-- В HTML-шаблоне -->
<script>
  window.CLICK_SESSION = '{{ session }}';
  window.CLICK_THEME = '{{ theme }}';
  window.CLICK_LANG = '{{ lang }}';
</script>
```

---

## 3. Backend API: Аутентификация

**Base URLs:**

| Окружение  | URL                                         |
| ---------- | ------------------------------------------- |
| Production | `https://one-platform.click.uz/merchant/v1` |

Запросы от имени пользователя (`get-user`, `orders`) требуют **два обязательных заголовка**:

```http
X-Miniapp-Api-Key: <ваш API ключ>
X-Click-Web-Session: <сессия пользователя из WebView>
```

Альтернативно `web-session` можно передать через cookie:

```http
Cookie: click-web-session=<uuid>
```

Методы точек `GET` / `PUT /merchant/v1/geo-points` (раздел 6) вызываются с вашего сервера без участия пользователя и требуют **только** `X-Miniapp-Api-Key`.

### Пример базового HTTP-клиента (JavaScript / fetch)

```js
const BASE_URL = 'https://one-platform.click.uz/merchant/v1';

async function clickApi(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Miniapp-Api-Key': process.env.CLICK_API_KEY,
      'X-Click-Web-Session': getUserSession(), // uuid из WebView
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error.code);
  }

  return response.json();
}
```

### Пример базового HTTP-клиента (Python / httpx)

```python
import httpx
import os

BASE_URL = "https://one-platform.click.uz/merchant/v1"

def click_api(path: str, session: str, method: str = "GET", body: dict = None):
    headers = {
        "X-Miniapp-Api-Key": os.environ["CLICK_API_KEY"],
        "X-Click-Web-Session": session,
    }
    with httpx.Client() as client:
        response = client.request(method, f"{BASE_URL}{path}", headers=headers, json=body)
        response.raise_for_status()
        return response.json()
```

---

## 4. Backend API: Получение профиля пользователя

Возвращает данные авторизованного пользователя Click по его `web-session`.

> Токен нужен **только** для получения данных пользователя. Для остальных операций достаточно `web-session`.

### Запрос

```http
GET /merchant/v1/get-user
X-Miniapp-Api-Key: <ключ>
X-Click-Web-Session: <uuid>
```

### Ответ `200 OK`

```json
{
  "client_id": 9000001,
  "name": "John",
  "surname": "Doe",
  "patronym": "Doe",
  "gender": "male",
  "phone_number": "998999000001"
}
```

### Пример (JavaScript)

```js
const user = await clickApi('/get-user');
console.log(`Привет, ${user.name}!`);
```

### Пример (Python)

```python
user = click_api("/get-user", session=web_session)
print(f"Привет, {user['name']}!")
```

### Пример (PHP)

```php
function getUser(string $session): array {
    $ch = curl_init('https://one-platform.click.uz/merchant/v1/get-user');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'X-Miniapp-Api-Key: ' . getenv('CLICK_API_KEY'),
            'X-Click-Web-Session: ' . $session,
        ],
    ]);
    $body = curl_exec($ch);
    curl_close($ch);
    return json_decode($body, true);
}
```

### Возможные ошибки

| HTTP  | Код               | Причина                                |
| ----- | ----------------- | -------------------------------------- |
| `401` | `INVALID_API_KEY` | Ключ отсутствует, неверный или отозван |
| `401` | `INVALID_SESSION` | Сессия отсутствует или истекла         |

---

## 5. Backend API: Создание заказа

Создаёт заказ в статусе `PENDING` для авторизованного пользователя.

> **Важно:** поле `total_amount` должно строго равняться сумме `product_price × product_quantity` по всем товарам. Иначе API вернёт `422 AMOUNT_SUM_MISMATCH`.

### Запрос

```http
POST /merchant/v1/orders
Content-Type: application/json
X-Miniapp-Api-Key: <ключ>
X-Click-Web-Session: <uuid>
```

### Тело запроса

```json
{
  "external_order_id": "merchant-ord-001",
  "total_amount": 35000,
  "currency": "UZS",
  "items": [
    {
      "product_name": "Хлеб",
      "product_price": 15000,
      "product_quantity": 1
    },
    {
      "product_name": "Кофе",
      "product_price": 10000,
      "product_quantity": 2
    }
  ]
}
```

### Схема полей

**Корневые поля:**

| Поле                | Тип            | Обязательно | Описание                                        |
| ------------------- | -------------- | ----------- | ----------------------------------------------- |
| `external_order_id` | string (1–128) | Нет         | Ваш внутренний ID заказа                        |
| `total_amount`      | number (≥ 1)   | **Да**      | Итоговая сумма. Должна равняться сумме по items |
| `currency`          | `UZS` / `USD`  | **Да**      | Валюта заказа                                   |
| `items`             | array (1–100)  | **Да**      | Список товаров                                  |
| `address_id`        | UUID / null    | Нет         | ID адреса доставки                              |

**Поля товара (`items[*]`):**

| Поле               | Тип            | Обязательно | Описание          |
| ------------------ | -------------- | ----------- | ----------------- |
| `product_name`     | string (1–200) | **Да**      | Название товара   |
| `product_price`    | number (≥ 1)   | **Да**      | Цена за единицу   |
| `product_quantity` | number (≥ 1)   | **Да**      | Количество        |
| `product_unitname` | string (1–50)  | Нет         | Единица измерения |
| `category_name`    | string (1–100) | Нет         | Категория товара  |

### Ответ `201 Created`

```json
{
  "id": "a1b2c3d4-...",
  "status": "PENDING"
}
```

### Пример (JavaScript)

```js
const items = [
  { product_name: 'Хлеб', product_price: 15000, product_quantity: 1 },
  { product_name: 'Кофе', product_price: 10000, product_quantity: 2 },
];

const total_amount = items.reduce(
  (sum, item) => sum + item.product_price * item.product_quantity,
  0,
);

const order = await clickApi('/orders', {
  method: 'POST',
  body: JSON.stringify({
    external_order_id: 'merchant-ord-001',
    total_amount,
    currency: 'UZS',
    items,
  }),
});

console.log('Заказ создан:', order.id);
```

### Пример (Python)

```python
items = [
    {"product_name": "Хлеб", "product_price": 15000, "product_quantity": 1},
    {"product_name": "Кофе", "product_price": 10000, "product_quantity": 2},
]

total_amount = sum(i["product_price"] * i["product_quantity"] for i in items)

order = click_api("/orders", session=web_session, method="POST", body={
    "external_order_id": "merchant-ord-001",
    "total_amount": total_amount,
    "currency": "UZS",
    "items": items,
})

print(f"Заказ создан: {order['id']}")
```

### Пример (PHP)

```php
function createOrder(string $session, array $items, string $currency = 'UZS'): array {
    $totalAmount = array_sum(array_map(
        fn($i) => $i['product_price'] * $i['product_quantity'], $items
    ));

    $payload = json_encode([
        'total_amount' => $totalAmount,
        'currency'     => $currency,
        'items'        => $items,
    ]);

    $ch = curl_init('https://one-platform.click.uz/merchant/v1/orders');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'X-Miniapp-Api-Key: ' . getenv('CLICK_API_KEY'),
            'X-Click-Web-Session: ' . $session,
        ],
    ]);
    $body = curl_exec($ch);
    curl_close($ch);
    return json_decode($body, true);
}
```

### Возможные ошибки

| HTTP  | Код                   | Причина                                       |
| ----- | --------------------- | --------------------------------------------- |
| `401` | `INVALID_API_KEY`     | Ключ отсутствует, неверный или отозван        |
| `401` | `INVALID_SESSION`     | Сессия отсутствует или истекла                |
| `422` | `AMOUNT_SUM_MISMATCH` | `total_amount` не совпадает с суммой по items |
| `400` | `VALIDATION_FAILED`   | Тело запроса не прошло валидацию схемы        |
| `500` | `INTERNAL_ERROR`      | Непредвиденная ошибка сервера                 |
| `503` | `INTERNAL_ERROR`      | Сервис сессий Click временно недоступен       |

---

## 6. Backend API: Точки (филиалы) миниаппа

Точки — это филиалы вашего заведения с координатами. По ним сортировка «Рядом» определяет ближайший к пользователю филиал. У миниаппа может быть ноль, одна или много точек (до 100); онлайн-сервисам без филиалов точки передавать не нужно — такие миниаппы показываются в конце списка «Рядом».

> **Срок:** передайте точки своих филиалов **до 15.01.2027**. Миниаппы без точек к этой дате показываются в конце списка «Рядом».

Методы вызываются с вашего сервера и требуют **только** заголовок `X-Miniapp-Api-Key`. Сессия пользователя (`X-Click-Web-Session`) не нужна. Точки сохраняются за тем миниаппом, которому принадлежит ключ.

**Правила сохранения:**

- `PUT` принимает **полный список** точек и **заменяет** им сохранённый список целиком. Чтобы добавить, изменить или удалить точку, отправьте весь актуальный список.
- Пустой список `"points": []` — не ошибка: он удаляет все точки, и миниапп ведёт себя как миниапп без координат.
- Если хотя бы одна точка не прошла проверку, **отклоняется весь список**: ни одна точка не сохраняется, прежний список остаётся без изменений. В ответе перечислены **все** ошибки. Исправьте или уберите ошибочные точки и отправьте список повторно.
- Точки с одинаковыми `lat` и `lng` сохраняются один раз — остаётся первая из них. Это не ошибка.
- ID точек **меняются при каждом сохранении** — не храните их у себя как постоянные идентификаторы.
- Изменения применяются в сортировке «Рядом» без повторной публикации миниаппа.

### Запрос: получить точки

```http
GET /merchant/v1/geo-points
X-Miniapp-Api-Key: <ключ>
```

### Ответ `200 OK`

```json
[
  {
    "id": "0b6f8f9e-3a4c-4d7b-9a51-2f1c0e7d5a10",
    "lat": 41.311081,
    "lng": 69.240562,
    "name": "Чиланзар",
    "address": "ул. Бунёдкор, 1"
  }
]
```

Если точек нет, возвращается пустой массив `[]`.

### Запрос: сохранить точки

```http
PUT /merchant/v1/geo-points
Content-Type: application/json
X-Miniapp-Api-Key: <ключ>
```

### Тело запроса

```json
{
  "points": [
    {
      "lat": 41.311081,
      "lng": 69.240562,
      "name": "Чиланзар",
      "address": "ул. Бунёдкор, 1"
    },
    {
      "lat": 39.654167,
      "lng": 66.959722
    }
  ]
}
```

### Схема полей

| Поле     | Тип           | Обязательно | Описание                                    |
| -------- | ------------- | ----------- | ------------------------------------------- |
| `points` | array (0–100) | **Да**      | Полный список точек. `[]` удаляет все точки |

**Поля точки (`points[*]`):**

| Поле      | Тип                    | Обязательно | Описание                                                          |
| --------- | ---------------------- | ----------- | ----------------------------------------------------------------- |
| `lat`     | number (от -90 до 90)  | **Да**      | Широта. Точка должна находиться в пределах Узбекистана            |
| `lng`     | number (от -180 до 180) | **Да**      | Долгота. Точка должна находиться в пределах Узбекистана           |
| `name`    | string (до 100)        | Нет         | Название точки. Пользователю не показывается                      |
| `address` | string (до 200)        | Нет         | Адрес точки. Пользователю не показывается                         |

Пробелы по краям `name` и `address` обрезаются. Пустая строка `""` или строка из одних пробелов не ошибка: она считается непереданным значением. Если `name` или `address` не переданы, в ответе для них возвращается пустая строка `""`, поэтому список из `GET` можно отправить в `PUT` без изменений.

Проверка «в пределах Узбекистана» использует те же границы регионов, по которым Click определяет регион пользователя по геопозиции. Точка за пределами страны — ошибка: сортировка «Рядом» работает только по Узбекистану. Границы в проверке упрощённые, поэтому у самой государственной границы результат может не совпасть с точной линией границы.

### Ответ `200 OK`

Возвращается сохранённый список (после удаления дублей), с новыми `id`:

```json
[
  {
    "id": "7c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
    "lat": 39.654167,
    "lng": 66.959722,
    "name": "",
    "address": ""
  },
  {
    "id": "0b6f8f9e-3a4c-4d7b-9a51-2f1c0e7d5a10",
    "lat": 41.311081,
    "lng": 69.240562,
    "name": "Чиланзар",
    "address": "ул. Бунёдкор, 1"
  }
]
```

Список отсортирован по `name`, затем по `id`.

### Ответ `400 Bad Request` — список отклонён

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Request failed validation.",
    "details": [
      {
        "field": "points.1.lat",
        "issue": "lat must not be greater than 90",
        "index": 1,
        "value": { "lat": 95, "lng": 69.240562 }
      },
      {
        "field": "points.2",
        "issue": "point is outside Uzbekistan",
        "index": 2,
        "value": { "lat": 55.755826, "lng": 37.6173 }
      }
    ]
  }
}
```

| Поле в `details[*]` | Описание                                                                      |
| ------------------- | ----------------------------------------------------------------------------- |
| `index`             | Позиция точки в переданном списке, **с нуля** (`0` — первая точка)            |
| `field`             | Поле с ошибкой: `points.<index>.<поле>` или `points.<index>` для точки целиком |
| `issue`             | Причина ошибки                                                                |
| `value`             | Точка в том виде, в котором вы её передали                                    |

Если у точки ошибки в нескольких полях, для каждого поля возвращается отдельная запись с тем же `index`. Ошибки уровня всего запроса (например, больше 100 точек или нет массива `points`) возвращаются без `index` и `value`.

**Тексты ошибок (`issue`):**

| `issue`                                                     | Причина                                     |
| ----------------------------------------------------------- | ------------------------------------------- |
| `lat must be a number conforming to the specified constraints` | `lat` не передан, пустой или не число       |
| `lat must not be greater than 90` / `lat must not be less than -90` | Широта вне диапазона                 |
| `lng must be a number conforming to the specified constraints` | `lng` не передан, пустой или не число       |
| `lng must not be greater than 180` / `lng must not be less than -180` | Долгота вне диапазона              |
| `point is outside Uzbekistan`                               | Точка за пределами Узбекистана              |
| `name must be a string` / `address must be a string`        | `name` или `address` — не строка            |
| `name must be shorter than or equal to 100 characters`      | `name` длиннее 100 символов (`address` — 200) |
| `points.<index> must be an object`                          | Элемент списка — не объект                  |
| `points must contain no more than 100 elements`             | В списке больше 100 точек                   |
| `points must be an array`                                   | Поле `points` не передано или не массив     |

### Пример (JavaScript)

```js
const BASE_URL = 'https://one-platform.click.uz/merchant/v1';

async function saveGeoPoints(points) {
  const response = await fetch(`${BASE_URL}/geo-points`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Miniapp-Api-Key': process.env.CLICK_API_KEY,
    },
    body: JSON.stringify({ points }),
  });
  const body = await response.json();

  if (!response.ok) {
    for (const d of body.error.details ?? []) {
      console.error(`Точка #${d.index}: ${d.field} — ${d.issue}`, d.value);
    }
    throw new Error(body.error.code);
  }

  return body;
}

const saved = await saveGeoPoints([
  { lat: 41.311081, lng: 69.240562, name: 'Чиланзар' },
  { lat: 39.654167, lng: 66.959722 },
]);
console.log('Сохранено точек:', saved.length);
```

### Пример (Python)

```python
import os
import httpx

BASE_URL = "https://one-platform.click.uz/merchant/v1"

def save_geo_points(points: list[dict]) -> list[dict]:
    response = httpx.put(
        f"{BASE_URL}/geo-points",
        headers={"X-Miniapp-Api-Key": os.environ["CLICK_API_KEY"]},
        json={"points": points},
    )
    body = response.json()
    if response.status_code != 200:
        for d in body["error"].get("details", []):
            print(f"Точка #{d.get('index')}: {d['field']} — {d['issue']}")
        raise RuntimeError(body["error"]["code"])
    return body

saved = save_geo_points([
    {"lat": 41.311081, "lng": 69.240562, "name": "Чиланзар"},
    {"lat": 39.654167, "lng": 66.959722},
])
print(f"Сохранено точек: {len(saved)}")
```

### Пример (PHP)

```php
function saveGeoPoints(array $points): array {
    $ch = curl_init('https://one-platform.click.uz/merchant/v1/geo-points');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST  => 'PUT',
        CURLOPT_POSTFIELDS     => json_encode(['points' => $points]),
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'X-Miniapp-Api-Key: ' . getenv('CLICK_API_KEY'),
        ],
    ]);
    $body = json_decode(curl_exec($ch), true);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($status !== 200) {
        throw new RuntimeException(json_encode($body['error'], JSON_UNESCAPED_UNICODE));
    }
    return $body;
}

$saved = saveGeoPoints([
    ['lat' => 41.311081, 'lng' => 69.240562, 'name' => 'Чиланзар'],
    ['lat' => 39.654167, 'lng' => 66.959722],
]);
```

### Возможные ошибки

| HTTP  | Код                 | Причина                                                                   |
| ----- | ------------------- | ------------------------------------------------------------------------- |
| `401` | `INVALID_API_KEY`   | Ключ отсутствует, неверный, отозван или истёк                             |
| `400` | `VALIDATION_FAILED` | Список отклонён целиком; все ошибочные точки перечислены в `error.details` |
| `500` | `INTERNAL_ERROR`    | Непредвиденная ошибка сервера                                             |

---

## 7. Коды ошибок

Все ошибки возвращаются в едином формате:

```json
{
  "error": {
    "code": "INVALID_SESSION",
    "message": "No session provided"
  }
}
```

Ошибки валидации (`VALIDATION_FAILED`) дополнительно содержат массив `details` с полем и причиной каждой ошибки. Для `PUT /merchant/v1/geo-points` в каждой записи есть ещё позиция точки в списке (`index`) и переданные значения (`value`) — пример в разделе 6.

### Полная таблица кодов

| HTTP  | `code`                | Причина                                                              |
| ----- | --------------------- | -------------------------------------------------------------------- |
| `400` | `VALIDATION_FAILED`   | Тело запроса не прошло schema validation; подробности в `details`    |
| `401` | `INVALID_API_KEY`     | Ключ отсутствует, неверного формата, отозван, истёк или не найден    |
| `401` | `INVALID_SESSION`     | `X-Click-Web-Session` отсутствует или отклонён сервисом Click        |
| `422` | `AMOUNT_SUM_MISMATCH` | `total_amount` ≠ сумме `product_price × product_quantity` по товарам |
| `500` | `INTERNAL_ERROR`      | Непредвиденная ошибка сервера                                        |
| `503` | `INTERNAL_ERROR`      | Сервис сессий Click временно недоступен, повторите запрос позже      |

### Рекомендации по обработке

```js
try {
  const order = await clickApi('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
} catch (err) {
  switch (err.message) {
    case 'INVALID_SESSION':
      // Уведомить пользователя и попросить перезайти в Click SuperApp
      showError('Сессия истекла. Пожалуйста, перезайдите в приложение.');
      break;
    case 'AMOUNT_SUM_MISMATCH':
      // Ошибка на стороне разработчика — пересчитайте total_amount
      console.error('Неверная сумма заказа');
      break;
    default:
      // Показать общую ошибку
      showError('Что-то пошло не так. Попробуйте позже.');
  }
}
```

---

## 8. Оплаты

Приём платежей идёт не через MiniApps API, а через биллинг Click: ваш сервер реализует **Prepare** и **Complete**, а оплата открывается по Deep Link.

### Порядок подключения

| Шаг | Действие                                                            | Где               |
| --- | ------------------------------------------------------------------- | ----------------- |
| 1   | Договор на приём платежей (или доп. соглашение) с комиссией MiniApp | Didox             |
| 2   | Получение `Merchant ID`, `Service ID`, `Secret Key`                 | Click             |
| 3   | Реализация методов Prepare и Complete                               | Ваш backend       |
| 4   | Заполнение Prepare URL и Complete (Result) URL                      | merchant.click.uz |
| 5   | Передача IP/домена/порта биллингового сервера для whitelist         | Менеджер Click    |
| 6   | Активация сервиса                                                   | Команда Click     |

### Идентификаторы

Для каждого MiniApp создаётся **отдельный** `Service ID` — переиспользовать существующие не допускается.

> ⚠️ Тестовые значения не выдаются. Настройка и тестирование выполняются сразу на рабочих `Merchant ID`, `Service ID` и `Secret Key`.

### Billing API

Prepare и Complete реализуются по документации [Shop API](https://docs.click.uz/shop-api). Callback URL для обоих методов заполняются в кабинете **merchant.click.uz** → раздел **«Сервисы»** → настройки нужного `Service ID`. После заполнения сообщите команде Click для активации сервиса.

Через merchant.click.uz также доступны отмена платежей, управление пользователями и доступами, выгрузка отчётов. Те же функции есть в мобильном приложении **Click Business**.

### Deep Link на оплату

```
https://my.click.uz/services/pay/?service_id={service_id}&merchant_id={merchant_id}&amount={amount}&transaction_param={transaction_param}&return_url={return_url}
```

`return_url` возвращает пользователя в MiniApp после оплаты. До кодирования (значение `url` уже URL-encoded):

```
https://my.click.uz/app/webView?mid={miniapp_id}&auth=true&hide_cross=true&show_header=true&url=https%3A%2F%2Fclick.test.uz%2F%3Ftransaction_id%3D
```

| Параметр | Значение |
|----------|----------|
| `url` | Адрес страницы MiniApp, URL-encoded. Ставьте последним, чтобы дописать к нему `transaction_id` |
| `auth` | `true` — открыть страницу с авторизацией пользователя Click |
| `show_header` | `true` — показать верхнюю панель WebView. **Без `show_header=true` WebView открывается без верхней панели** — это не ошибка контейнера |
| `hide_cross` | `true` — скрыть кнопку закрытия (крестик), `false` — показать |
| `mid` | ID MiniApp в Click One. **В `return_url` указывайте обязательно:** эту ссылку собираете вы, платформа `mid` в неё не добавляет. Без `mid` экран после оплаты не привязан к MiniApp — в шапке вместо названия MiniApp «MiniApps» |

> Значения `auth`, `show_header` и `hide_cross` в `return_url` должны совпадать с «Настройкой запуска» вашего MiniApp в Click One. Иначе после оплаты страница откроется с другим оформлением — например, с крестиком, которого в MiniApp нет.

В Deep Link `return_url` **должен быть URL-encoded**:

```
return_url=https%3A%2F%2Fmy.click.uz%2Fapp%2FwebView%3Fmid%3D{miniapp_id}%26auth%3Dtrue%26hide_cross%3Dtrue%26show_header%3Dtrue%26url%3Dhttps%253A%252F%252Fclick.test.uz%252F%253Ftransaction_id%253D
```

### Перед первым реальным платежом

- Проверьте, что Prepare URL и Complete URL заполнены в merchant.click.uz, и сообщите команде Click для активации сервиса.
- Передайте менеджеру Click **домен (при наличии), IP-адрес и порт** биллингового сервера — они добавляются в белый список Firewall.
- IP-адрес **должен быть статическим**. Об изменении IP или домена уведомляйте команду Click заранее, до правки настроек сервера.
- Настройте логирование запросов и ответов в точках Prepare и Complete (Confirm) — при разборе ошибок платежей Click запросит эти логи.

### Фискализация

Фискализация чеков **обязательна** и может быть реализована на одной из двух сторон:

- **На стороне Click** — Click берёт на себя весь процесс фискализации.
- **На стороне партнёра** — партнёр самостоятельно реализует фискализацию в своей системе.

Сторона выбирается при оформлении договора; для фискализации на стороне Click дополнительно предоставляются данные по ИКПУ. Если проект использует более одного ИКПУ, необходимо интегрировать метод фискализации чеков.

> 📄 Подробнее: [Фискализация данных](https://docs.click.uz/en/fiscalization/) · [Метод фискализации чеков](https://docs.click.uz/merchant-api/fiscalization)

---

## 9. Sandbox: тестовая среда

Для разработки используйте публичный sandbox MiniApp API key и один из фиксированных sandbox UUID как `X-Click-Web-Session`. Каждый UUID возвращает тестовый профиль на любом окружении, включая production.

### Sandbox credentials

| Header                | Sandbox value                         | Назначение                                      |
| --------------------- | ------------------------------------- | ----------------------------------------------- |
| `X-Miniapp-Api-Key`   | `mak_test.docs_sandbox_mock_key_0000000000` | MiniApp API key для тестирования запросов в sandbox |
| `X-Click-Web-Session` | `8c0702dc-0eda-4d96-a663-b344fd38e9fe` | Sandbox web-session тестового пользователя      |

> Работает только из `/merchant-docs/reference`, только с sandbox UUID и только при `test=true`.

### Точки (филиалы) в sandbox

Методы `GET` / `PUT /merchant/v1/geo-points` (раздел 6) можно вызвать в sandbox с тем же ключом `mak_test.docs_sandbox_mock_key_0000000000`; `X-Click-Web-Session` для них не обязателен (если передан, это должен быть sandbox UUID). В sandbox работают все проверки: можно получить и успешный ответ `200`, и ошибки валидации `400` — например, отправьте точку с `"lat": 95` или координаты за пределами Узбекистана (`"lat": 55.755826, "lng": 37.6173`).

> ⚠️ В sandbox все пользуются одним тестовым MiniApp: сохранённый там список точек общий и может быть перезаписан другими. Ваши настоящие точки сохраняются только с вашим собственным ключом.

### Тестовые пользователи

| `X-Click-Web-Session`                  | `client_id` | Имя                          | Телефон      |
| -------------------------------------- | ----------- | ---------------------------- | ------------ |
| `8c0702dc-0eda-4d96-a663-b344fd38e9fe` | 9000001     | John Doe Doe                 | 998999000001 |
| `d0479e8b-d54a-4b80-b3a5-bafd5e5fd025` | 9000002     | Aziza Karimova Akmalovna     | 998999000002 |
| `1ace482f-d30d-4e72-b338-c1ac8d312506` | 9000003     | Bobur Tursunov Olimovich     | 998999000003 |
| `4530d621-a553-4412-b8f6-c5cafc88327b` | 9000004     | Dilnoza Saidova Rustamovna   | 998999000004 |
| `f20f6493-be00-4fb0-b1cb-1650fe9be602` | 9000005     | Eldor Yusupov Bakhodirovich  | 998999000005 |
| `e3f5b215-8b1e-401f-bd91-c5ffdc145acf` | 9000006     | Feruza Mirzaeva Sherzodovna  | 998999000006 |
| `6b2b7456-7830-4024-8618-8fda6b2f0adc` | 9000007     | Gulnora Abdullaeva Nodirovna | 998999000007 |
| `1093c3d2-7ed0-4bb4-9a22-2e3f10c37189` | 9000008     | Hasan Rahimov Davronovich    | 998999000008 |
| `ec0e0395-a2b3-464d-8212-6264cf35fafc` | 9000009     | Iroda Tashpulatova Akmalovna | 998999000009 |
| `1af60c5c-6dbe-471a-b330-01746c92e313` | 9000010     | Jasur Nazarov Komilovich     | 998999000010 |

> ⚠️ Sandbox-заказы пишутся в ту же таблицу `order`, что и реальные. Используйте sandbox только для проверки интеграции — **не для нагрузочного тестирования**.

### Тестовый домен

Тестовый домен **не обязан** быть в зоне `.uz` — подойдёт любой домен, включая `localhost`.

```
✅ https://my-miniapp.example.com
✅ https://miniapp.mycompany.dev
✅ http://localhost:3000
```

---

## 10. Кеширование и WebView

### Кеширование файлов

Кеш управляется WebView операционной системы — Click не контролирует этот процесс. При обновлении файлов WebView может продолжать отдавать старый кеш.

**Решение:** используйте версионирование файлов:

```html
<!-- Плохо: WebView закешировал /app.js и не обновит его -->
<script src="/app.js"></script>

<!-- Хорошо: новое имя = новый файл -->
<script src="/app.js?v=20250521"></script>
<!-- или -->
<script src="/app.v2.js"></script>
```

| Параметр               | Детали                                   |
| ---------------------- | ---------------------------------------- |
| Управление кешем       | WebView (iOS / Android)                  |
| Ограничение по размеру | Зависит от платформы, точного лимита нет |
| Срок хранения          | Определяется WebView, непредсказуем      |

### Жизненный цикл WebView

WebView **не сохраняет состояние** между сессиями. При закрытии и повторном открытии мини-апп стартует заново.

> **Рекомендация:** Если нужно восстанавливать прогресс пользователя (незавершённые формы, корзина), сохраняйте состояние на стороне сервера и восстанавливайте его при старте по `web-session`.

---

## 11. Часто задаваемые вопросы

**Как долго живёт `web-session`?**
30 минут. После истечения все запросы с этой сессией вернут `401 INVALID_SESSION`. Для получения новой сессии пользователь должен перезайти в Click SuperApp.

**Нужно ли уведомлять пользователя об истёкшей сессии?**
На ваше усмотрение, но рекомендуется — иначе все последующие запросы будут молча отклоняться.

**Есть ли rate limit на API?**
Нет. Интеграционный API не имеет ограничений по количеству запросов и рассчитан на реальную пользовательскую нагрузку.

**Для чего нужен токен (`X-Miniapp-Api-Key`)?**
Исключительно для идентификации вашего MiniApp. `X-Click-Web-Session` — для идентификации пользователя. Методам точек (`/merchant/v1/geo-points`) нужен только токен.

**Нужно ли заново публиковать миниапп после изменения точек?**
Нет. Новый список точек применяется в сортировке «Рядом» без повторной публикации.

**Можно ли использовать домен вне зоны `.uz`?**
Да, ограничений по домену нет.

---

_Документация охватывает Click MiniApps API v1.0. По вопросам интеграции обращайтесь к команде Click._

