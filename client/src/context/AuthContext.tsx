// Kontekst autentykacji — przechowuje użytkownika i token, udostępnia login/register/logout i refreshUser.
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import api from '../services/api';
import type { User, LoginRequest, RegisterRequest, AuthResponse } from '../types/auth';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateUserLocally: (updates: Partial<User>) => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Odczytuje token JWT z localStorage przy starcie aplikacji.
function getInitialToken(): string | null {
  return localStorage.getItem('token');
}

// Odczytuje dane użytkownika z localStorage przy starcie aplikacji.
function getInitialUser(): User | null {
  const saved = localStorage.getItem('user');
  return saved ? JSON.parse(saved) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getInitialUser);
  const [token, setToken] = useState<string | null>(getInitialToken);
  const [isLoading] = useState(false);

  // Loguje użytkownika — zapisuje token i dane do localStorage.
  const login = async (data: LoginRequest) => {
    const response = await api.post<AuthResponse>('/auth/login', data);
    const { user, token } = response.data;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setToken(token);
    setUser(user);
  };

  // Rejestruje nowe konto i od razu loguje użytkownika.
  const register = async (data: RegisterRequest) => {
    const response = await api.post<AuthResponse>('/auth/register', data);
    const { user, token } = response.data;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setToken(token);
    setUser(user);
  };

  // Usuwa token i dane użytkownika — wylogowuje.
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  // Pobiera aktualne dane profilu z API i aktualizuje stan.
  const refreshUser = useCallback(async () => {
    try {
      const response = await api.get<{ user: User }>('/auth/profile');
      const updatedUser = response.data.user;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch {
      // jeśli token wygasł, interceptor w api.ts przekieruje na /login
    }
  }, []);

  // Aktualizuje dane użytkownika lokalnie bez zapytania do API.
  const updateUserLocally = (updates: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    localStorage.setItem('user', JSON.stringify(updated));
    setUser(updated);
  };

  const isAdmin = user?.role === 'ADMIN';

  return (
    <AuthContext.Provider value={{
      user, token, isLoading, login, register, logout, refreshUser, updateUserLocally, isAdmin
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}