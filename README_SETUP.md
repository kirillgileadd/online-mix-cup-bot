# Инструкция по установке и запуску

## Установка зависимостей

```bash
npm install
```

## Настройка переменных окружения

Создайте файл `.env` в корне проекта со следующим содержимым:

```
TELEGRAM_BOT_TOKEN=your_bot_token_here
ADMIN_CHAT_ID=your_admin_chat_id_here
BACKEND_API_URL=http://localhost:3000/api
WELCOME_IMAGE_URL=https://example.com/welcome.jpg
```

### Как получить значения:

1. **TELEGRAM_BOT_TOKEN**: 
   - Откройте Telegram и найдите бота [@BotFather](https://t.me/BotFather)
   - Отправьте команду `/newbot` и следуйте инструкциям
   - Скопируйте полученный токен

2. **ADMIN_CHAT_ID**: 
   - Найдите бота [@userinfobot](https://t.me/userinfobot) в Telegram
   - Отправьте ему любое сообщение
   - Скопируйте ваш Chat ID

3. **BACKEND_API_URL**: 
   - URL вашего backend API (по умолчанию: `http://localhost:3000/api`)

4. **WELCOME_IMAGE_URL** (опционально): 
   - URL изображения для приветственного сообщения

## Сборка проекта

```bash
npm run build
```

## Запуск бота

### Режим разработки (с автоперезагрузкой):
```bash
npm run dev
```

### Продакшн режим:
```bash
npm start
```

## Структура проекта

```
online-mix-cup-bot/
├── src/
│   ├── index.ts      # Точка входа приложения
│   ├── bot.ts        # Основная логика бота
│   ├── api.ts        # API клиент для работы с backend
│   └── types.ts      # TypeScript типы
├── dist/             # Скомпилированный JavaScript (создается после сборки)
├── package.json
├── tsconfig.json
└── .env              # Переменные окружения (создайте вручную)
```

## API Endpoints

Бот ожидает следующие endpoints на вашем backend:

### GET /tournaments
Возвращает список доступных турниров.

**Ответ:**
```json
[
  {
    "id": 1,
    "name": "Турнир 1",
    "description": "Описание турнира"
  }
]
```

### POST /users/register
Регистрирует пользователя на турнир.

**Тело запроса:**
```json
{
  "tournamentId": 1,
  "discordNick": "username#1234",
  "mmr": 2500,
  "role": "Carry",
  "telegramUserId": 123456789,
  "telegramUsername": "username"
}
```

## Функционал бота

1. **Команда /start** - отправляет приветственное сообщение с кнопкой регистрации
2. **Кнопка "Регистрация на турнир"** - получает список турниров и отображает их как inline кнопки
3. **Выбор турнира** - запускает пошаговую форму регистрации
4. **Заполнение формы** - бот последовательно запрашивает:
   - Ник в Discord
   - MMR
   - Роль
5. **Завершение регистрации** - отправляет данные на backend и уведомляет администратора

