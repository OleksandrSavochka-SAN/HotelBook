// Typy autentykacji: User, LoginRequest, RegisterRequest, AuthResponse.
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  walletBalance: number;
  isVerified?: boolean;
  createdAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}