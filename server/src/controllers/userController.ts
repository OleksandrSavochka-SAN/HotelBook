import { Request, Response } from 'express';
import prisma from '../utils/prisma';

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
}