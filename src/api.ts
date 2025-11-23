import axios, { AxiosInstance } from "axios";
import {
  Tournament,
  UserRegistrationData,
  ApplicationWithTournament,
} from "./types";

export class ApiClient {
  private client: AxiosInstance;

  constructor(baseURL: string) {
    const normalizedURL = baseURL.trim().replace(/[;,\s]+$/, "");

    console.log("🔗 Инициализация API клиента с URL:", normalizedURL);

    this.client = axios.create({
      baseURL: normalizedURL,
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
        // Заголовок для ngrok Free (обход предупреждения браузера)
        "ngrok-skip-browser-warning": "true",
      },
    });
  }

  async getTournaments(): Promise<Tournament[]> {
    try {
      console.log(this.client, "getTournaments");
      const response = await this.client.get<Tournament[]>("/tournaments");
      return response.data;
    } catch (error) {
      console.error("Ошибка при получении списка турниров:", error);
      throw new Error("Не удалось получить список турниров");
    }
  }

  async registerUser(
    data: UserRegistrationData
  ): Promise<ApplicationWithTournament> {
    try {
      const response = await this.client.post<ApplicationWithTournament>(
        "users/register",
        data
      );
      return response.data;
    } catch (error: unknown) {
      console.error("Ошибка при регистрации пользователя:", error);
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(
          error.response.data?.message || "Ошибка при регистрации на сервере"
        );
      }
      throw new Error("Не удалось зарегистрировать пользователя");
    }
  }
}
