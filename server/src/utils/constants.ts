// Stałe konfiguracyjne aplikacji — czas życia JWT, parametry bcrypt i role użytkowników.
export const JWT_EXPIRES_IN = '24h';
export const SALT_ROUNDS = 10;
export const MIN_PASSWORD_LENGTH = 6;

export const ROLES = {
  GUEST: 'GUEST',
  ADMIN: 'ADMIN',
} as const;