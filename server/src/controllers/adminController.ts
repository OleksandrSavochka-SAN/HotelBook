import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Konfiguracja multer — upload zdjęć hoteli
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadDir = path.join(__dirname, '../../public/images/hotels');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Dozwolone formaty: JPG, PNG, WebP'));
  }
};

export const uploadPhoto = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // max 5MB
});

export class AdminController {

  // GET /api/admin/hotels — lista WSZYSTKICH hoteli (w tym UNAVAILABLE)
  static async getAllHotels(_req: Request, res: Response): Promise<void> {
    try {
      const hotels = await prisma.hotel.findMany({
        orderBy: { id: 'asc' },
        include: {
          city: true,
          rooms: true,
          amenities: { include: { amenity: true } },
        },
      });

      res.json(hotels);
    } catch (error) {
      console.error('Błąd pobierania hoteli (admin):', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // GET /api/admin/hotels/:id — szczegóły hotelu (admin, każdy status)
  static async getHotelById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const hotel = await prisma.hotel.findUnique({
        where: { id: Number(id) },
        include: {
          city: true,
          rooms: true,
          photos: { orderBy: { orderNum: 'asc' } },
          amenities: { include: { amenity: true } },
        },
      });

      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      res.json(hotel);
    } catch (error) {
      console.error('Błąd pobierania hotelu (admin):', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // GET /api/admin/amenities — lista wszystkich udogodnień
  static async getAllAmenities(_req: Request, res: Response): Promise<void> {
    try {
      const amenities = await prisma.amenity.findMany({
        orderBy: { id: 'asc' },
      });

      res.json(amenities);
    } catch (error) {
      console.error('Błąd pobierania udogodnień:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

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

  // GET /api/admin/stats — statystyki dla dashboardu
  static async getStats(_req: Request, res: Response): Promise<void> {
    try {
      // Łączna liczba rezerwacji
      const totalReservations = await prisma.reservation.count();

      // Rezerwacje według statusu
      const reservationsByStatus = await prisma.reservation.groupBy({
        by: ['status'],
        _count: { id: true },
      });

      // Łączne przychody (rezerwacje CONFIRMED + COMPLETED)
      const revenueResult = await prisma.reservation.aggregate({
        _sum: { totalPrice: true },
        where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
      });
      const totalRevenue = revenueResult._sum.totalPrice || 0;

      // Liczba hoteli
      const totalHotels = await prisma.hotel.count();

      // Liczba pokoi
      const totalRooms = await prisma.room.count();

      // Liczba użytkowników (gości)
      const totalUsers = await prisma.user.count({ where: { role: 'GUEST' } });

      // Rezerwacje per miasto
      const reservationsByCity = await prisma.reservation.findMany({
        where: { status: { not: 'CANCELLED' } },
        select: {
          room: {
            select: {
              hotel: {
                select: {
                  city: { select: { name: true } },
                },
              },
            },
          },
        },
      });

      const cityMap: Record<string, number> = {};
      reservationsByCity.forEach((r) => {
        const cityName = r.room.hotel.city.name;
        cityMap[cityName] = (cityMap[cityName] || 0) + 1;
      });
      const citiesData = Object.entries(cityMap).map(([name, count]) => ({ name, count }));

      // Rezerwacje per miesiąc (ostatnie 12 miesięcy)
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const recentReservations = await prisma.reservation.findMany({
        where: {
          createdAt: { gte: twelveMonthsAgo },
          status: { not: 'CANCELLED' },
        },
        select: {
          createdAt: true,
          totalPrice: true,
        },
      });

      const monthlyMap: Record<string, { count: number; revenue: number }> = {};
      recentReservations.forEach((r) => {
        const key = `${r.createdAt.getFullYear()}-${String(r.createdAt.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyMap[key]) monthlyMap[key] = { count: 0, revenue: 0 };
        monthlyMap[key].count += 1;
        monthlyMap[key].revenue += Number(r.totalPrice);
      });

      const monthlyData = Object.entries(monthlyMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, data]) => ({ month, ...data }));

      // Top 5 hoteli (po liczbie rezerwacji)
      const topHotelsRaw = await prisma.reservation.groupBy({
        by: ['roomId'],
        _count: { id: true },
        where: { status: { not: 'CANCELLED' } },
        orderBy: { _count: { id: 'desc' } },
        take: 20,
      });

      const roomIds = topHotelsRaw.map((r) => r.roomId);
      const rooms = await prisma.room.findMany({
        where: { id: { in: roomIds } },
        select: { id: true, hotel: { select: { id: true, name: true } } },
      });

      const hotelCountMap: Record<number, { name: string; count: number }> = {};
      topHotelsRaw.forEach((r) => {
        const room = rooms.find((rm) => rm.id === r.roomId);
        if (room) {
          const hotelId = room.hotel.id;
          if (!hotelCountMap[hotelId]) {
            hotelCountMap[hotelId] = { name: room.hotel.name, count: 0 };
          }
          hotelCountMap[hotelId].count += r._count.id;
        }
      });

      const topHotels = Object.values(hotelCountMap)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      res.json({
        totalReservations,
        totalRevenue: Number(totalRevenue),
        totalHotels,
        totalRooms,
        totalUsers,
        reservationsByStatus: reservationsByStatus.map((s) => ({
          status: s.status,
          count: s._count.id,
        })),
        citiesData,
        monthlyData,
        topHotels,
      });
    } catch (error) {
      console.error('Błąd pobierania statystyk:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // POST /api/admin/hotels/:id/photos — upload zdjęcia
  static async addPhoto(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const file = req.file;

      if (!file) {
        res.status(400).json({ message: 'Nie przesłano pliku' });
        return;
      }

      const hotel = await prisma.hotel.findUnique({ where: { id: Number(id) } });
      if (!hotel) {
        // Usuń przesłany plik
        fs.unlinkSync(file.path);
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      // Policz istniejące zdjęcia, żeby ustawić orderNum
      const photoCount = await prisma.hotelPhoto.count({ where: { hotelId: Number(id) } });

      const altText = req.body.altText || `${hotel.name} - zdjęcie ${photoCount + 1}`;

      const photo = await prisma.hotelPhoto.create({
        data: {
          url: `/images/hotels/${file.filename}`,
          altText,
          orderNum: photoCount,
          hotelId: Number(id),
        },
      });

      res.status(201).json({ message: 'Zdjęcie dodane', photo });
    } catch (error) {
      console.error('Błąd uploadu zdjęcia:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // DELETE /api/admin/photos/:photoId — usuń zdjęcie
  static async deletePhoto(req: Request, res: Response): Promise<void> {
    try {
      const { photoId } = req.params;

      const photo = await prisma.hotelPhoto.findUnique({ where: { id: Number(photoId) } });
      if (!photo) {
        res.status(404).json({ message: 'Zdjęcie nie znalezione' });
        return;
      }

      // Usuń plik z dysku (jeśli to lokalny plik)
      if (photo.url.startsWith('/images/')) {
        const filePath = path.join(__dirname, '../../public', photo.url);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }

      await prisma.hotelPhoto.delete({ where: { id: Number(photoId) } });

      res.json({ message: 'Zdjęcie usunięte' });
    } catch (error) {
      console.error('Błąd usuwania zdjęcia:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // PATCH /api/admin/photos/:photoId — edytuj altText/orderNum
  static async updatePhoto(req: Request, res: Response): Promise<void> {
    try {
      const { photoId } = req.params;
      const { altText, orderNum } = req.body;

      const photo = await prisma.hotelPhoto.findUnique({ where: { id: Number(photoId) } });
      if (!photo) {
        res.status(404).json({ message: 'Zdjęcie nie znalezione' });
        return;
      }

      const updated = await prisma.hotelPhoto.update({
        where: { id: Number(photoId) },
        data: {
          ...(altText !== undefined && { altText }),
          ...(orderNum !== undefined && { orderNum }),
        },
      });

      res.json({ message: 'Zdjęcie zaktualizowane', photo: updated });
    } catch (error) {
      console.error('Błąd edycji zdjęcia:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }

  // GET /api/admin/reservations — lista wszystkich rezerwacji (dla admina)
  static async getAllReservations(req: Request, res: Response): Promise<void> {
    try {
      const { status, page = '1', limit = '20' } = req.query;

      const where: Record<string, unknown> = {};
      if (status && typeof status === 'string') {
        where.status = status;
      }

      const pageNum = Math.max(1, Number(page));
      const limitNum = Math.min(50, Math.max(1, Number(limit)));
      const skip = (pageNum - 1) * limitNum;

      const [reservations, total] = await Promise.all([
        prisma.reservation.findMany({
          where,
          skip,
          take: limitNum,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { id: true, email: true, firstName: true, lastName: true },
            },
            room: {
              select: {
                id: true,
                type: true,
                roomNumber: true,
                pricePerNight: true,
                hotel: {
                  select: {
                    id: true,
                    name: true,
                    city: { select: { name: true } },
                  },
                },
              },
            },
          },
        }),
        prisma.reservation.count({ where }),
      ]);

      res.json({
        reservations,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    } catch (error) {
      console.error('Błąd pobierania rezerwacji admina:', error);
      res.status(500).json({ message: 'Błąd serwera' });
    }
  }
}