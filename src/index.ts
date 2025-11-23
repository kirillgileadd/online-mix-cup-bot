import * as dotenv from "dotenv";
import { TournamentBot } from "./bot";

// Загружаем переменные окружения
dotenv.config();

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;
const BACKEND_API_URL =
  process.env.BACKEND_API_URL || "http://localhost:3000/api";
const WELCOME_IMAGE_URL = process.env.WELCOME_IMAGE_URL;
const PAYMENT_CONTACT = process.env.PAYMENT_CONTACT;

if (!BOT_TOKEN) {
  console.error(
    "❌ Ошибка: TELEGRAM_BOT_TOKEN не установлен в переменных окружения"
  );
  process.exit(1);
}

if (!ADMIN_CHAT_ID) {
  console.error(
    "❌ Ошибка: ADMIN_CHAT_ID не установлен в переменных окружения"
  );
  process.exit(1);
}

// Создаем и запускаем бота
const bot = new TournamentBot(
  BOT_TOKEN,
  BACKEND_API_URL,
  ADMIN_CHAT_ID,
  WELCOME_IMAGE_URL,
  PAYMENT_CONTACT
);

console.log("✅ Бот успешно запущен!");
