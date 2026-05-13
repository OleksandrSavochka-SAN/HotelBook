// Kontroler autentykacji — deleguje żądania rejestracji, logowania i profilu do AuthService.
import { Request, Response } from 'express';
import { AuthService } from '../services/authService';

export class AuthController {

  // POST /api/auth/register — tworzy nowe konto użytkownika.
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.register(req.body);
      res.status(201).json({
        message: 'Rejestracja zakończona pomyślnie',
        ...result,
      });
    } catch (error: any) {
      const status = error.status || 500;
      const message = error.message || 'Błąd serwera';
      res.status(status).json({ message });
    }
  }

  // POST /api/auth/login — weryfikuje dane i zwraca token JWT.
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.login(req.body);
      res.json({
        message: 'Logowanie zakończone pomyślnie',
        ...result,
      });
    } catch (error: any) {
      const status = error.status || 500;
      const message = error.message || 'Błąd serwera';
      res.status(status).json({ message });
    }
  }

  // GET /api/auth/profile — zwraca dane profilu zalogowanego użytkownika.
  static async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const user = await AuthService.getProfile(req.user!.userId);
      res.json({ user });
    } catch (error: any) {
      const status = error.status || 500;
      const message = error.message || 'Błąd serwera';
      res.status(status).json({ message });
    }
  }
}