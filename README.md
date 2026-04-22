# 🐾 Tuzik — Система управління грумінг-салоном

**Tuzik** — повнофункціональна веб-система для управління грумінг-салоном з онлайн-записом, AI-розпізнаванням порід, Telegram-сповіщеннями та аналітикою.

---

## 📋 Зміст

- [Технології](#-технології)
- [Функціональність](#-функціональність)
- [Архітектура](#-архітектура)
- [Встановлення](#-встановлення)
- [Конфігурація](#-конфігурація)
- [API документація](#-api-документація)
- [AI-модуль](#-ai-модуль)

---

## 🛠 Технології

### Backend
| Технологія | Версія | Призначення |
|-----------|--------|-------------|
| .NET | 10.0 | Основний фреймворк |
| ASP.NET Core | 10.0 | Web API |
| Entity Framework Core | 9.0.4 | ORM |
| PostgreSQL | 16+ | База даних |
| Hangfire | 1.8.17 | Фонові задачі |
| QuestPDF | 2024.10.2 | Генерація PDF-чеків |
| ClosedXML | 0.104.1 | Excel-звіти |
| Telegram.Bot | 21.7.1 | Telegram сповіщення |
| ONNX Runtime | 1.19.2 | AI інференс |
| SixLabors.ImageSharp | 3.1.5 | Обробка зображень |
| BCrypt.Net | 4.0.3 | Хешування паролів |

### Frontend
| Технологія | Версія | Призначення |
|-----------|--------|-------------|
| Angular | 21.1.0 | SPA фреймворк |
| PrimeNG | 21.1.1 | UI компоненти |
| PrimeFlex | 4.0.0 | CSS утиліти |
| Chart.js | 4.4.7 | Графіки аналітики |
| RxJS | 7.8.0 | Реактивне програмування |
| TypeScript | 5.9.2 | Мова програмування |

---

## ✨ Функціональність

### Клієнтська частина
- **Онлайн-запис** — вибір послуг, грумера, дати та часу
- **Управління улюбленцями** — додавання, редагування профілів тварин
- **Оплата** — імітація оплати карткою з валідацією алгоритмом Луна
- **Промокоди** — знижки у %, фіксовані, на першу покупку
- **Telegram-сповіщення** — прив'язка акаунту, нагадування за 24г/2г
- **Email-сповіщення** — підтвердження записів, нагадування
- **PDF-чеки** — завантаження чеків після оплати
- **AI-розпізнавання порід** — визначення породи за фото (37 порід)
- **Бонусна програма** — накопичення та використання балів

### Адміністрування
- **Управління записами** — перегляд, підтвердження, скасування
- **Грумери** — створення профілів, розкладів, спеціалізацій
- **Послуги** — каталог з цінами за типом/розміром тварини
- **Клієнти** — перегляд профілів, історії
- **Промокоди** — створення, налаштування лімітів
- **Аналітика** — дохід, завантаженість, популярні послуги

### Публічна частина
- Головна сторінка з інформацією про салон
- Каталог послуг з цінами
- Галерея робіт
- Сторінка контактів

---

## 🏗 Архітектура

```
Tuzik/
├── Tuzik.Server/           # ASP.NET Core Web API
│   ├── Controllers/        # REST API контролери
│   ├── Services/           # Бізнес-логіка
│   ├── Models/             # EF Core моделі
│   ├── DTOs/               # Data Transfer Objects
│   ├── Data/               # DbContext, міграції, сідер
│   ├── AI/                 # ONNX модель розпізнавання порід
│   ├── Documents/          # QuestPDF шаблони
│   └── Jobs/               # Hangfire задачі
│
├── tuzik.client/           # Angular SPA
│   └── src/
│       ├── app/
│       │   ├── pages/      # Сторінки (booking, profile, admin...)
│       │   ├── components/ # Загальні компоненти
│       │   ├── services/   # HTTP сервіси
│       │   ├── guards/     # Route guards
│       │   └── models/     # TypeScript інтерфейси
│       ├── assets/         # Статичні файли
│       └── styles/         # Глобальні стилі
│
├── Tuzik.AppHost/          # .NET Aspire оркестрація
└── Tuzik.ServiceDefaults/  # Загальні конфігурації
```

### Діаграма компонентів

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                             │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐           │
│  │ Booking │ │ Profile │ │  Admin  │ │Analytics│           │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘           │
│       └──────────┬┴──────────┬┴───────────┘                │
│                  │  ApiService                              │
└──────────────────┼──────────────────────────────────────────┘
                   │ HTTPS
┌──────────────────┼──────────────────────────────────────────┐
│                  │  Backend                                 │
│  ┌───────────────▼───────────────┐                         │
│  │        Controllers            │                         │
│  │  (Auth, Appointments, ...)    │                         │
│  └───────────────┬───────────────┘                         │
│                  │                                          │
│  ┌───────────────▼───────────────┐                         │
│  │         Services              │                         │
│  │  ┌─────────┐ ┌─────────────┐  │                         │
│  │  │Payment  │ │Notification │  │                         │
│  │  │PromoCode│ │PDF, Export  │  │                         │
│  │  │Groomer  │ │AI Breed     │  │                         │
│  │  └─────────┘ └─────────────┘  │                         │
│  └───────────────┬───────────────┘                         │
│                  │                                          │
│  ┌───────────────▼───────────────┐    ┌─────────────────┐  │
│  │    Entity Framework Core      │    │    Hangfire     │  │
│  └───────────────┬───────────────┘    │   Background    │  │
│                  │                    │     Jobs        │  │
│  ┌───────────────▼───────────────┐    └─────────────────┘  │
│  │        PostgreSQL             │                         │
│  └───────────────────────────────┘                         │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Встановлення

### Вимоги
- .NET SDK 10.0+
- Node.js 20+
- PostgreSQL 16+
- Git

### Кроки встановлення

1. **Клонування репозиторію**
```bash
git clone https://github.com/your-repo/tuzik.git
cd tuzik/Tuzik
```

2. **Налаштування бази даних**
```bash
# Створіть базу даних PostgreSQL
createdb tuzik
```

3. **Налаштування Backend**
```bash
cd Tuzik.Server

# Відредагуйте appsettings.json з вашими налаштуваннями
# або використовуйте User Secrets:
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Database=tuzik;Username=postgres;Password=yourpassword"

# Застосуйте міграції
dotnet ef database update

# Запустіть сервер
dotnet run
```

4. **Налаштування Frontend**
```bash
cd ../tuzik.client

# Встановіть залежності
npm install

# Запустіть dev-сервер
npm start
```

5. **Відкрийте браузер**
- Frontend: http://localhost:4201
- API: http://localhost:5186
- Swagger: http://localhost:5186/openapi

---

## ⚙ Конфігурація

### appsettings.json

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Database=tuzik;Username=postgres;Password=..."
  },
  "Telegram": {
    "BotToken": "YOUR_BOT_TOKEN",
    "BotUsername": "YourBotUsername"
  },
  "AI": {
    "ModelPath": "Models/pet_breed_vit.onnx",
    "FallbackModelPath": "Models/pet_breed_resnet34.onnx",
    "RateLimitPerHour": 10
  }
}
```

### Змінні середовища

| Змінна | Опис |
|--------|------|
| `ConnectionStrings__DefaultConnection` | PostgreSQL connection string |
| `Telegram__BotToken` | Токен Telegram бота |
| `ASPNETCORE_ENVIRONMENT` | Development / Production |

---

## 📡 API документація

### Основні ендпоінти

#### Аутентифікація
```
POST /api/auth/register     # Реєстрація
POST /api/auth/login        # Вхід
POST /api/auth/logout       # Вихід
GET  /api/auth/me           # Поточний користувач
```

#### Записи (Appointments)
```
GET    /api/appointments              # Список записів (admin)
GET    /api/appointments/my           # Мої записи
POST   /api/appointments              # Створити запис
PUT    /api/appointments/{id}/status  # Змінити статус
GET    /api/appointments/slots        # Доступні слоти
```

#### Грумери
```
GET  /api/groomers              # Список грумерів
GET  /api/groomers/{id}         # Деталі грумера
GET  /api/groomers/{id}/slots   # Слоти грумера
```

#### Послуги
```
GET  /api/services              # Каталог послуг
GET  /api/services/{id}/price   # Ціна послуги
```

#### Оплата
```
POST /api/payments/process      # Обробка оплати
GET  /api/payments/{id}/status  # Статус оплати
```

#### Промокоди
```
GET    /api/promocodes            # Всі промокоди (admin)
POST   /api/promocodes            # Створити промокод (admin)
PUT    /api/promocodes/{id}       # Оновити промокод (admin)
DELETE /api/promocodes/{id}       # Видалити промокод (admin)
GET    /api/promocodes/validate/{code}  # Валідація промокоду
POST   /api/promocodes/apply      # Застосувати промокод
```

#### PDF-чеки
```
GET /api/receipts/{appointmentId}  # Завантажити чек
```

#### AI розпізнавання
```
POST /api/breedrecognition/recognize       # Розпізнати породу (file)
POST /api/breedrecognition/recognize-base64  # Розпізнати породу (base64)
GET  /api/breedrecognition/status          # Статус AI моделі
GET  /api/breedrecognition/breeds          # Список підтримуваних порід
```

#### Telegram
```
GET  /api/telegram/link-code    # Отримати код прив'язки
POST /api/telegram/unlink       # Відв'язати Telegram
```

---

## 🤖 AI-модуль

### Розпізнавання порід

Система використовує ONNX-модель на базі Vision Transformer (ViT), навчену на датасеті **Oxford-IIIT Pet Dataset**.

### Підтримувані породи (37)

#### Собаки (25)
| Порода (UK) | Порода (EN) |
|-------------|-------------|
| Американський бульдог | American Bulldog |
| Американський пітбультер'єр | American Pit Bull Terrier |
| Англійський кокер-спанієль | English Cocker Spaniel |
| Англійський сетер | English Setter |
| Бассет-хаунд | Basset Hound |
| Бігль | Beagle |
| Боксер | Boxer |
| Гаванський біхон | Havanese |
| Кеєсхонд | Keeshond |
| Курцхаар | German Shorthaired Pointer |
| Леонбергер | Leonberger |
| Мопс | Pug |
| Ньюфаундленд | Newfoundland |
| Піренейська гірська | Great Pyrenees |
| Померанський шпіц | Pomeranian |
| Пшеничний тер'єр | Wheaten Terrier |
| Самоїд | Samoyed |
| Сенбернар | Saint Bernard |
| Стаффордширський бультер'єр | Staffordshire Bull Terrier |
| Цвергпінчер | Miniature Pinscher |
| Чихуахуа | Chihuahua |
| Шіба-іну | Shiba Inu |
| Шотландський тер'єр | Scottish Terrier |
| Йоркширський тер'єр | Yorkshire Terrier |
| Японський хін | Japanese Chin |

#### Коти (12)
| Порода (UK) | Порода (EN) |
|-------------|-------------|
| Абісинська | Abyssinian |
| Бенгальська | Bengal |
| Бірманська | Birman |
| Бомбейська | Bombay |
| Британська короткошерста | British Shorthair |
| Єгипетська мау | Egyptian Mau |
| Мейн-кун | Maine Coon |
| Перська | Persian |
| Регдол | Ragdoll |
| Російська блакитна | Russian Blue |
| Сіамська | Siamese |
| Сфінкс | Sphynx |

### Обмеження

> ⚠️ **Важливо:** Модель розпізнає **тільки** породи з наведеного списку.
> Популярні породи як **Лабрадор**, **Хаскі**, **Джек-рассел**, **Акіта-іну**, **Німецька вівчарка** — **не підтримуються**.
> Для непідтриманих порід модель покаже найближчу схожу породу з доступних.

### Rate Limiting
- 10 запитів на годину на IP адресу
- Захист від зловживань

---

## 📄 Ліцензія

MIT License. Вільне використання для навчальних та комерційних цілей.

---

## 👥 Автори

- Дизайн: PrimeNG Aura Theme + Custom CSS
- AI модель: Oxford-IIIT Pet Dataset
