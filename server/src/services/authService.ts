import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma';
import { RegisterRequest, LoginRequest, JwtPayload } from '../types/auth';
import { SALT_ROUNDS, JWT_EXPIRES_IN, MIN_PASSWORD_LENGTH } from '../utils/constants';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

export class AuthService {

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

  private static generateToken(user: { id: number; email: string; role: string }): string {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }
}