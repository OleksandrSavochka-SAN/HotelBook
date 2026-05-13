// Definicje typów TypeScript dla autentykacji — interfejsy żądań i ładunku tokena JWT.
export interface RegisterRequest {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}