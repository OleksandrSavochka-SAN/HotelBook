// Kontroler rezerwacji — tworzenie, przeglądanie i anulowanie rezerwacji użytkownika.
import { Request, Response } from 'express';
import { ReservationService } from '../services/reservationService';

export class ReservationController {

  // POST /api/reservations
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const reservation = await ReservationService.create(req.user!.userId, req.body);
      res.status(201).json({
        message: 'Rezerwacja utworzona pomyślnie',
        reservation,
      });
    } catch (error: any) {
      const status = error.status || 500;
      res.status(status).json({ message: error.message || 'Błąd serwera' });
    }
  }

  // GET /api/reservations
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const page  = parseInt(req.query.page  as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip  = (page - 1) * limit;

      const [reservations, total] = await Promise.all([
        ReservationService.getByUserId(req.user!.userId, skip, limit),
        ReservationService.countByUserId(req.user!.userId),
      ]);

      res.json({
        reservations,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (error: any) {
      res.status(500).json({ message: 'Błąd pobierania rezerwacji' });
    }
  }

  // GET /api/reservations/:id
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const reservation = await ReservationService.getById(Number(req.params.id), req.user!.userId);
      res.json(reservation);
    } catch (error: any) {
      const status = error.status || 500;
      res.status(status).json({ message: error.message || 'Błąd serwera' });
    }
  }

  // PATCH /api/reservations/:id/cancel
  static async cancel(req: Request, res: Response): Promise<void> {
    try {
      const reservation = await ReservationService.cancel(Number(req.params.id), req.user!.userId);
      res.json({
        message: 'Rezerwacja anulowana, środki zwrócone na portfel',
        reservation,
      });
    } catch (error: any) {
      const status = error.status || 500;
      res.status(status).json({ message: error.message || 'Błąd serwera' });
    }
  }
}