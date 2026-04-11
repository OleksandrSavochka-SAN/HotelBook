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
      const reservations = await ReservationService.getByUserId(req.user!.userId);
      res.json(reservations);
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