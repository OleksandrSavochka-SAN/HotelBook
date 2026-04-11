import { Request, Response } from 'express';
import prisma from '../utils/prisma';

export class AdminController {

  // POST /api/admin/hotels — dodaj hotel
  static async createHotel(req: Request, res: Response): Promise<void> {
    try {
      const { name, description, address, stars, cityId, amenityIds } = req.body;

      if (!name || !description || !address || !stars || !cityId) {
        res.status(400).json({ message: 'Wszystkie pola są wymagane' });
        return;
      }

      const city = await prisma.city.findUnique({ where: { id: cityId } });
      if (!city) {
        res.status(404).json({ message: 'Miasto nie znalezione' });
        return;
      }

      const hotel = await prisma.hotel.create({
        data: {
          name,
          description,
          address,
          stars,
          cityId,
        },
      });

      // Dodaj udogodnienia
      if (amenityIds && amenityIds.length > 0) {
        await prisma.hotelAmenity.createMany({
          data: amenityIds.map((amenityId: number) => ({
            hotelId: hotel.id,
            amenityId,
          })),
        });
      }

      const fullHotel = await prisma.hotel.findUnique({
        where: { id: hotel.id },
        include: {
          city: true,
          amenities: { include: { amenity: true } },
        },
      });

      res.status(201).json({
        message: 'Hotel dodany pomyślnie',
        hotel: fullHotel,
      });
    } catch (error) {
      console.error('Błąd dodawania hotelu:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // PUT /api/admin/hotels/:id — edytuj hotel
  static async updateHotel(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, description, address, stars, cityId, amenityIds } = req.body;

      const hotel = await prisma.hotel.findUnique({ where: { id: Number(id) } });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      await prisma.hotel.update({
        where: { id: Number(id) },
        data: {
          ...(name && { name }),
          ...(description && { description }),
          ...(address && { address }),
          ...(stars && { stars }),
          ...(cityId && { cityId }),
        },
      });

      // Aktualizuj udogodnienia (usuń stare, dodaj nowe)
      if (amenityIds) {
        await prisma.hotelAmenity.deleteMany({ where: { hotelId: Number(id) } });
        if (amenityIds.length > 0) {
          await prisma.hotelAmenity.createMany({
            data: amenityIds.map((amenityId: number) => ({
              hotelId: Number(id),
              amenityId,
            })),
          });
        }
      }

      const fullHotel = await prisma.hotel.findUnique({
        where: { id: Number(id) },
        include: {
          city: true,
          amenities: { include: { amenity: true } },
          rooms: true,
        },
      });

      res.json({
        message: 'Hotel zaktualizowany',
        hotel: fullHotel,
      });
    } catch (error) {
      console.error('Błąd edycji hotelu:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // PATCH /api/admin/hotels/:id/status — zmień status
  static async updateHotelStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!['ACTIVE', 'UNAVAILABLE'].includes(status)) {
        res.status(400).json({ message: 'Status musi być ACTIVE lub UNAVAILABLE' });
        return;
      }

      const hotel = await prisma.hotel.findUnique({ where: { id: Number(id) } });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      // Sprawdź przyszłe rezerwacje jeśli dezaktywujemy
      if (status === 'UNAVAILABLE') {
        const today = new Date();
        const futureReservations = await prisma.reservation.count({
          where: {
            room: { hotelId: Number(id) },
            status: { in: ['CONFIRMED', 'PENDING'] },
            checkIn: { gt: today },
          },
        });

        if (futureReservations > 0) {
          res.status(400).json({
            message: `Nie można dezaktywować — hotel ma ${futureReservations} przyszłych rezerwacji. Najpierw je anuluj.`,
          });
          return;
        }
      }

      const updated = await prisma.hotel.update({
        where: { id: Number(id) },
        data: { status },
      });

      res.json({
        message: `Status hotelu zmieniony na ${status}`,
        hotel: updated,
      });
    } catch (error) {
      console.error('Błąd zmiany statusu:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // POST /api/admin/hotels/:id/rooms — dodaj pokój
  static async createRoom(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { type, description, pricePerNight, capacity, maxStay, roomNumber } = req.body;

      if (!type || !description || !pricePerNight || !capacity || !roomNumber) {
        res.status(400).json({ message: 'Wszystkie pola są wymagane' });
        return;
      }

      if (!['SINGLE', 'DOUBLE', 'APARTMENT'].includes(type)) {
        res.status(400).json({ message: 'Typ pokoju musi być SINGLE, DOUBLE lub APARTMENT' });
        return;
      }

      const hotel = await prisma.hotel.findUnique({ where: { id: Number(id) } });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      const room = await prisma.room.create({
        data: {
          type,
          description,
          pricePerNight,
          capacity,
          maxStay: maxStay || 14,
          roomNumber,
          hotelId: Number(id),
        },
      });

      res.status(201).json({
        message: 'Pokój dodany pomyślnie',
        room,
      });
    } catch (error) {
      console.error('Błąd dodawania pokoju:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // PUT /api/admin/rooms/:id — edytuj pokój
  static async updateRoom(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { type, description, pricePerNight, capacity, maxStay, roomNumber } = req.body;

      const room = await prisma.room.findUnique({ where: { id: Number(id) } });
      if (!room) {
        res.status(404).json({ message: 'Pokój nie znaleziony' });
        return;
      }

      if (type && !['SINGLE', 'DOUBLE', 'APARTMENT'].includes(type)) {
        res.status(400).json({ message: 'Typ pokoju musi być SINGLE, DOUBLE lub APARTMENT' });
        return;
      }

      const updated = await prisma.room.update({
        where: { id: Number(id) },
        data: {
          ...(type && { type }),
          ...(description && { description }),
          ...(pricePerNight && { pricePerNight }),
          ...(capacity && { capacity }),
          ...(maxStay && { maxStay }),
          ...(roomNumber && { roomNumber }),
        },
      });

      res.json({
        message: 'Pokój zaktualizowany',
        room: updated,
      });
    } catch (error) {
      console.error('Błąd edycji pokoju:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }
}