export interface Tournament {
  id: number;
  name: string;
  status: "draft" | "collecting" | "running" | "finished";
  eventDate: string | null;
  price: number;
  prizePool: number | null;
  createdAt: string;
}

export interface ApplicationWithTournament {
  id: number;
  userId: number;
  tournamentId: number;
  mmr: number;
  gameRoles: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  tournament: Tournament;
}

export interface UserRegistrationData {
  telegramId: string;
  username: string | null;
  photoUrl: string | null;
  discordUsername: string | null;
  nickname: string;
  tournamentId: number;
  mmr: number;
  gameRoles: string;
}

export interface UserState {
  step:
    | "idle"
    | "waiting_nickname"
    | "waiting_discord"
    | "waiting_mmr"
    | "waiting_role";
  tournamentId?: number;
  discordUsername?: string;
  nickname?: string;
  mmr?: number;
  gameRoles?: string;
}
