// Serwis autentykacji — logika rejestracji, logowania, profilu i OAuth GitHub.
import axios from 'axios';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma';
import { RegisterRequest, LoginRequest, JwtPayload } from '../types/auth';
import { SALT_ROUNDS, JWT_EXPIRES_IN, MIN_PASSWORD_LENGTH } from '../utils/constants';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

export class AuthService {

  // Waliduje dane, sprawdza unikalność e-maila, haszuje hasło i tworzy konto.
  static async register(data: RegisterRequest) {
    // Walidacja
    if (!data.email || !data.firstName || !data.lastName || !data.password) {
      throw { status: 400, message: 'Wszystkie pola są wymagane' };
    }

    if (data.password.length < MIN_PASSWORD_LENGTH) {
      throw { status: 400, message: `Hasło musi mieć minimum ${MIN_PASSWORD_LENGTH} znaków` };
    }

    // Sprawdzenie czy email już istnieje
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw { status: 409, message: 'Użytkownik z tym adresem e-mail już istnieje' };
    }

    // Haszowanie hasła
    const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);

    // Utworzenie użytkownika
    const user = await prisma.user.create({
      data: {
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        password: hashedPassword,
      },
    });

    // Generowanie tokena
    const token = AuthService.generateToken(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        walletBalance: user.walletBalance,
      },
      token,
    };
  }

  // Weryfikuje e-mail i hasło (blokuje konta GitHub), zwraca token JWT.
  static async login(data: LoginRequest) {
    // Walidacja
    if (!data.email || !data.password) {
      throw { status: 400, message: 'E-mail i hasło są wymagane' };
    }

    // Szukanie użytkownika
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      throw { status: 401, message: 'Nieprawidłowy e-mail lub hasło' };
    }

    if (!user.password) {
      throw { status: 400, message: 'To konto używa logowania przez GitHub.' };
    }

    // Sprawdzenie hasła
    const isPasswordValid = await bcrypt.compare(data.password, user.password);

    if (!isPasswordValid) {
      throw { status: 401, message: 'Nieprawidłowy e-mail lub hasło' };
    }

    // Generowanie tokena
    const token = AuthService.generateToken(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        walletBalance: user.walletBalance,
      },
      token,
    };
  }

  // Pobiera dane profilu użytkownika z bazy danych.
  static async getProfile(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        walletBalance: true,
        isVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw { status: 404, message: 'Użytkownik nie znaleziony' };
    }

    return user;
  }

  // Wymienia kod OAuth GitHub na token, tworzy konto jeśli użytkownik loguje się po raz pierwszy.
  static async loginWithGithub(code: string) {
    const tokenRes = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      },
      { headers: { Accept: 'application/json' } }
    );

    const accessToken = tokenRes.data.access_token;
    if (!accessToken) {
      throw { status: 400, message: 'Nie udało się uzyskać tokena GitHub.' };
    }

    const userRes = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const githubId = String(userRes.data.id);

    let user = await prisma.user.findFirst({ where: { githubId } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: `user${githubId}@hotelbook.pl`,
          firstName: 'New',
          lastName: 'User',
          password: null,
          githubId,
        },
      });
    }

    const token = AuthService.generateToken(user);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        walletBalance: user.walletBalance,
      },
      token,
    };
  }

  // Generuje podpisany token JWT zawierający userId, e-mail i rolę.
  private static generateToken(user: { id: number; email: string; role: string }): string {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }
}