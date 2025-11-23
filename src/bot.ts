import TelegramBot from "node-telegram-bot-api";
import { ApiClient } from "./api";
import { UserState, UserRegistrationData } from "./types";
import dayjs from "dayjs";

export class TournamentBot {
  private bot: TelegramBot;
  private apiClient: ApiClient;
  private adminChatId: string;
  private userStates: Map<number, UserState> = new Map();
  private welcomeImageUrl?: string;
  private botToken: string;
  private paymentContact?: string;

  constructor(
    token: string,
    apiBaseUrl: string,
    adminChatId: string,
    welcomeImageUrl?: string,
    paymentContact?: string
  ) {
    this.botToken = token;
    this.bot = new TelegramBot(token, { polling: true });
    this.apiClient = new ApiClient(apiBaseUrl);
    this.adminChatId = adminChatId;
    this.welcomeImageUrl = welcomeImageUrl;
    this.paymentContact = paymentContact;
    this.setupHandlers();
  }

  private setupHandlers(): void {
    // Обработка команды /start
    this.bot.onText(/\/start/, async (msg) => {
      const chatId = msg.chat.id;
      await this.handleStart(chatId);
    });

    // Обработка callback_query (нажатия на inline кнопки)
    this.bot.on("callback_query", async (query) => {
      const chatId = query.message?.chat.id;
      const data = query.data;
      const userId = query.from.id;

      if (!chatId || !data) return;

      await this.bot.answerCallbackQuery(query.id);

      if (data === "register_tournament") {
        await this.handleRegisterTournament(chatId);
      } else if (data === "back_to_start") {
        await this.handleStart(chatId);
      } else if (data.startsWith("tournament_")) {
        const tournamentIdString = data.replace("tournament_", "");
        const tournamentId = Number(tournamentIdString);
        if (Number.isNaN(tournamentId)) {
          await this.bot.sendMessage(
            chatId,
            "❌ Не удалось определить выбранный турнир. Попробуйте еще раз."
          );
          return;
        }
        await this.handleTournamentSelection(chatId, userId, tournamentId);
      }
    });

    // Обработка текстовых сообщений (для пошагового заполнения формы)
    this.bot.on("message", async (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from?.id;
      const text = msg.text;

      if (!userId || !text) return;

      // Пропускаем команды
      if (text.startsWith("/")) return;

      const userState = this.userStates.get(userId);
      if (!userState || userState.step === "idle") return;

      await this.handleUserInput(chatId, userId, text, userState);
    });
  }

  private async handleStart(chatId: number): Promise<void> {
    const welcomeText = `🎮 Добро пожаловать в бот регистрации на турниры Mixify!

Здесь вы можете зарегистрироваться на доступные турниры. Нажмите кнопку ниже, чтобы начать.`;

    const keyboard = {
      inline_keyboard: [
        [
          {
            text: "Регистрация на турнир",
            callback_data: "register_tournament",
          },
        ],
      ],
    };

    try {
      if (this.welcomeImageUrl) {
        await this.bot.sendPhoto(chatId, this.welcomeImageUrl, {
          caption: welcomeText,
          reply_markup: keyboard,
        });
      } else {
        await this.bot.sendMessage(chatId, welcomeText, {
          reply_markup: keyboard,
        });
      }
    } catch (error) {
      console.error("Ошибка при отправке приветственного сообщения:", error);
      await this.bot.sendMessage(chatId, welcomeText, {
        reply_markup: keyboard,
      });
    }
  }

  private async handleRegisterTournament(chatId: number): Promise<void> {
    try {
      const tournaments = await this.apiClient.getTournaments();

      if (tournaments.length === 0) {
        await this.bot.sendMessage(
          chatId,
          "❌ К сожалению, сейчас нет доступных турниров для регистрации."
        );
        return;
      }

      const keyboard = {
        inline_keyboard: tournaments.map((tournament) => {
          const dateText = tournament.eventDate
            ? dayjs(tournament.eventDate).format("DD.MM.YYYY")
            : "Дата уточняется";
          return [
            {
              text: `${tournament.name} - ${dateText}`,
              callback_data: `tournament_${tournament.id}`,
            },
          ];
        }),
      };

      await this.bot.sendMessage(
        chatId,
        "🏆 Выберите турнир для регистрации:",
        { reply_markup: keyboard }
      );
    } catch (error) {
      console.error("Ошибка при получении турниров:", error);
      await this.bot.sendMessage(
        chatId,
        "❌ Произошла ошибка при загрузке списка турниров. Попробуйте позже."
      );
    }
  }

  private async handleTournamentSelection(
    chatId: number,
    userId: number,
    tournamentId: number
  ): Promise<void> {
    // Инициализируем состояние пользователя
    this.userStates.set(userId, {
      step: "waiting_nickname",
      tournamentId,
    });

    await this.bot.sendMessage(
      chatId,
      "📝 Для регистрации необходимо заполнить форму.\n\nВведите ваш игровой ник:"
    );
  }

  private async handleUserInput(
    chatId: number,
    userId: number,
    text: string,
    userState: UserState
  ): Promise<void> {
    switch (userState.step) {
      case "waiting_nickname":
        const nicknameInput = text.trim();
        if (!nicknameInput) {
          await this.bot.sendMessage(
            chatId,
            "❌ Ник обязателен. Пожалуйста, укажите ваш игровой ник:"
          );
          return;
        }
        userState.nickname = nicknameInput;
        userState.step = "waiting_discord";
        await this.bot.sendMessage(chatId, "Введите ваш Discord username:");
        break;

      case "waiting_discord":
        const discordInput = text.trim();
        if (!discordInput || discordInput.length === 0) {
          await this.bot.sendMessage(
            chatId,
            "❌ Discord username обязателен для регистрации. Пожалуйста, введите ваш Discord:"
          );
          return;
        }
        userState.discordUsername = discordInput;
        userState.step = "waiting_mmr";
        await this.bot.sendMessage(chatId, "Введите ваш MMR:");
        break;

      case "waiting_mmr":
        const mmrText = text.trim();
        // Проверяем, что введено именно число (не дробное, не текст)
        if (!/^\d+$/.test(mmrText)) {
          await this.bot.sendMessage(
            chatId,
            "❌ MMR должен быть целым числом. Пожалуйста, введите только цифры (например: 2500):"
          );
          return;
        }
        const mmr = parseInt(mmrText, 10);
        if (isNaN(mmr) || mmr < 0) {
          await this.bot.sendMessage(
            chatId,
            "❌ MMR должен быть числом от 0 и выше. Пожалуйста, введите корректное значение:"
          );
          return;
        }
        userState.mmr = mmr;
        userState.step = "waiting_role";
        await this.bot.sendMessage(
          chatId,
          "Введите вашу роль/роли в игре (например: 1, 2, 3, 5):"
        );
        break;

      case "waiting_role":
        userState.gameRoles = text.trim();
        await this.completeRegistration(chatId, userId, userState);
        break;
    }
  }

  private async completeRegistration(
    chatId: number,
    userId: number,
    userState: UserState
  ): Promise<void> {
    if (
      !userState.tournamentId ||
      !userState.nickname ||
      !userState.discordUsername ||
      userState.mmr === undefined ||
      !userState.gameRoles
    ) {
      await this.bot.sendMessage(
        chatId,
        "❌ Произошла ошибка при обработке данных. Попробуйте начать заново с команды /start"
      );
      this.userStates.delete(userId);
      return;
    }

    try {
      // Получаем информацию о пользователе
      const userInfo = await this.bot.getChat(chatId);
      const telegramUsername = userInfo.username || null;

      // Получаем фото профиля пользователя (если доступно)
      let photoUrl: string | null = null;
      try {
        const userProfilePhotos = await this.bot.getUserProfilePhotos(userId, {
          limit: 1,
        });
        if (
          userProfilePhotos.total_count > 0 &&
          userProfilePhotos.photos[0] &&
          userProfilePhotos.photos[0].length > 0
        ) {
          const fileId = userProfilePhotos.photos[0][0].file_id;
          const file = await this.bot.getFile(fileId);
          photoUrl = `https://api.telegram.org/file/bot${this.botToken}/${file.file_path}`;
        }
      } catch (photoError) {
        console.log("Не удалось получить фото профиля:", photoError);
        // Продолжаем без фото
      }

      const registrationData: UserRegistrationData = {
        telegramId: userId.toString(),
        username: telegramUsername,
        photoUrl: photoUrl,
        nickname: userState.nickname,
        discordUsername: userState.discordUsername, // Обязательное поле
        tournamentId: userState.tournamentId,
        mmr: userState.mmr,
        gameRoles: userState.gameRoles,
      };

      // Отправляем данные на backend
      const application = await this.apiClient.registerUser(registrationData);

      // Отправляем уведомление администратору
      await this.sendAdminNotification(registrationData);

      // Форматируем дату регистрации
      const registrationDate = new Date(application.createdAt);
      const formattedDate = registrationDate.toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      // Форматируем дату турнира (если есть)
      let tournamentDateText = "";
      if (application.tournament.eventDate) {
        const eventDate = new Date(application.tournament.eventDate);
        tournamentDateText = `\n📅 Дата турнира: ${eventDate.toLocaleDateString(
          "ru-RU",
          {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }
        )}`;
      }

      // Статус турнира на русском
      const statusMap: Record<string, string> = {
        draft: "Черновик",
        collecting: "Сбор заявок",
        running: "Идет",
        finished: "Завершен",
      };
      const tournamentStatus =
        statusMap[application.tournament.status] ||
        application.tournament.status;

      // Статус заявки на русском
      const applicationStatusMap: Record<string, string> = {
        pending: "На рассмотрении",
        approved: "Одобрена",
        rejected: "Отклонена",
      };
      const applicationStatus =
        applicationStatusMap[application.status] || application.status;

      const priceLine =
        typeof application.tournament.price === "number"
          ? `\n🎟 Стоимость участия: ${application.tournament.price}₽`
          : "";
      const prizeLine =
        application.tournament.prizePool !== null
          ? `\n🏅 Призовой фонд: ${application.tournament.prizePool}₽`
          : "";
      const paymentContactLine = this.paymentContact
        ? `\n💬 По вопросам оплаты пишите: ${this.paymentContact}`
        : "";

      // Формируем финальное сообщение
      const successMessage = `✅ Вы успешно зарегистрировались!

🏆 Турнир: ${application.tournament.name}
📝 Статус заявки: ${applicationStatus}
📅 Дата регистрации: ${formattedDate}${tournamentDateText}${priceLine}${prizeLine}${paymentContactLine}`;

      // Кнопка "Вернуться в начало"
      const keyboard = {
        inline_keyboard: [
          [
            {
              text: "🏠 Вернуться в начало",
              callback_data: "back_to_start",
            },
          ],
        ],
      };

      // Отправляем сообщение пользователю об успехе с кнопкой
      await this.bot.sendMessage(chatId, successMessage, {
        reply_markup: keyboard,
      });

      // Очищаем состояние пользователя
      this.userStates.delete(userId);
    } catch (error) {
      console.error("Ошибка при регистрации:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Неизвестная ошибка";
      await this.bot.sendMessage(
        chatId,
        `❌ Произошла ошибка при регистрации: ${errorMessage}\n\nПопробуйте начать заново с команды /start`
      );
      this.userStates.delete(userId);
    }
  }

  private async sendAdminNotification(
    data: UserRegistrationData
  ): Promise<void> {
    const message = `🔔 Новая регистрация на турнир!

📋 Данные регистрации:
• Турнир ID: ${data.tournamentId}
• Telegram ID: ${data.telegramId}
${data.nickname ? `• Ник: ${data.nickname}` : ""}
${data.username ? `• Telegram username: @${data.username}` : ""}
${data.discordUsername ? `• Discord username: ${data.discordUsername}` : ""}
${data.photoUrl ? `• Фото профиля: ${data.photoUrl}` : ""}
• MMR: ${data.mmr}
• Роли: ${data.gameRoles}`;

    try {
      await this.bot.sendMessage(this.adminChatId, message);
    } catch (error) {
      console.error("Ошибка при отправке уведомления администратору:", error);
    }
  }
}
