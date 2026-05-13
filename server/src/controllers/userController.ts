// Kontroler użytkownika — zarządzanie portfelem, danymi osobowymi i hasłem.
import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import bcrypt from 'bcryptjs';

export class UserController {

  // PATCH /api/user/wallet — doładuj portfel
  static async topUpWallet(req: Request, res: Response): Promise<void> {
    try {
      const { amount } = req.body;

      if (!amount || typeof amount !== 'number' || amount <= 0) {
        res.status(400).json({ message: 'Kwota musi być liczbą większą od 0' });
        return;
      }

      if (amount > 10000) {
        res.status(400).json({ message: 'Maksymalna kwota doładowania to 10 000 PLN' });
        return;
      }

      const user = await prisma.user.update({
        where: { id: req.user!.userId },
        data: { walletBalance: { increment: amount } },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          walletBalance: true,
        },
      });

      res.json({
        message: `Doładowano portfel o ${amount.toFixed(2)} PLN`,
        walletBalance: user.walletBalance,
        user,
      });
    } catch (error) {
      console.error('Błąd doładowania portfela:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // PUT /api/user/profile — edycja danych osobowych
  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const { firstName, lastName } = req.body;

      if (!firstName || !lastName) {
        res.status(400).json({ message: 'Imię i nazwisko są wymagane' });
        return;
      }

      if (firstName.length < 2 || lastName.length < 2) {
        res.status(400).json({ message: 'Imię i nazwisko muszą mieć co najmniej 2 znaki' });
        return;
      }

      const user = await prisma.user.update({
        where: { id: req.user!.userId },
        data: { firstName, lastName },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          walletBalance: true,
        },
      });

      res.json({
        message: 'Profil zaktualizowany pomyślnie',
        user,
      });
    } catch (error) {
      console.error('Błąd aktualizacji profilu:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // PATCH /api/user/password — zmiana hasła
  static async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({ message: 'Obecne i nowe hasło są wymagane' });
        return;
      }

      if (newPassword.length < 6) {
        res.status(400).json({ message: 'Nowe hasło musi mieć co najmniej 6 znaków' });
        return;
      }

      // Pobierz użytkownika z hasłem
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: { password: true },
      });

      if (!user) {
        res.status(404).json({ message: 'Użytkownik nie znaleziony' });
        return;
      }

      // Konta GitHub nie mają hasła — zmiana hasła niedostępna.
      if (!user.password) {
        res.status(400).json({ message: 'Konta zalogowane przez GitHub nie obsługują zmiany hasła' });
        return;
      }

      // Sprawdź obecne hasło
      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        res.status(400).json({ message: 'Obecne hasło jest nieprawidłowe' });
        return;
      }

      // Zahashuj nowe hasło
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { id: req.user!.userId },
        data: { password: hashedPassword },
      });

      res.json({ message: 'Hasło zmienione pomyślnie' });
    } catch (error) {
      console.error('Błąd zmiany hasła:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }
}