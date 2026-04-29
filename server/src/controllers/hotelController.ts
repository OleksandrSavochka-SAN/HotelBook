import { Request, Response } from 'express';
import prisma from '../utils/prisma';

export class HotelController {

  // GET /api/hotels — lista hoteli z filtrami
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const {
        cityId,
        stars,
        amenities,
        minPrice,
        maxPrice,
        checkIn,
        checkOut,
        guests,
        sortBy,
        page = '1',
        limit = '10',
      } = req.query;

      // Budowanie warunków WHERE dla hotelu
      const where: any = { status: 'ACTIVE', rooms: { some: {} } };

      if (cityId) {
        where.cityId = Number(cityId);
      }

      if (stars) {
        const starsArray = (stars as string).split(',').map(Number);
        where.stars = { in: starsArray };
      }

      if (amenities) {
        const amenityIds = (amenities as string).split(',').map(Number);
        where.AND = [
          ...(where.AND ?? []),
          ...amenityIds.map((id) => ({
            amenities: { some: { amenityId: id } },
          })),
        ];
      }

      // Filtr po cenie — hotel musi mieć pokój w przedziale cenowym
      if (minPrice || maxPrice) {
        where.rooms = {
          some: {
            pricePerNight: {
              ...(minPrice ? { gte: Number(minPrice) } : {}),
              ...(maxPrice ? { lte: Number(maxPrice) } : {}),
            },
          },
        };
      }

      // Filtr po liczbie gości
      if (guests) {
        where.rooms = {
          some: {
            ...where.rooms?.some,
            capacity: { gte: Number(guests) },
          },
        };
      }

      // Filtr dostępności — wyklucz hotele, których WSZYSTKIE pokoje są zajęte
      if (checkIn && checkOut) {
        const checkInDate = new Date(checkIn as string);
        const checkOutDate = new Date(checkOut as string);

        where.rooms = {
          some: {
            ...where.rooms?.some,
            reservations: {
              none: {
                status: { not: 'CANCELLED' },
                checkIn: { lt: checkOutDate },
                checkOut: { gt: checkInDate },
              },
            },
          },
        };
      }

      // Paginacja
      const pageNum = Math.max(1, Number(page));
      const limitNum = Math.min(50, Math.max(1, Number(limit)));
      const skip = (pageNum - 1) * limitNum;

      const include = {
        city: true,
        amenities: { include: { amenity: true } },
        photos: { orderBy: { orderNum: 'asc' as const }, take: 1 },
        rooms: { select: { pricePerNight: true } },
      };

      // Zapytanie
      // Prisma 5.x nie obsługuje orderBy po _min relacji to-many — sortowanie po cenie odbywa się w JS
      let hotels: Awaited<ReturnType<typeof prisma.hotel.findMany<{ include: typeof include }>>>;
      let total: number;

      if (sortBy === 'price_asc' || sortBy === 'price_desc') {
        const all = await prisma.hotel.findMany({ where, include });
        all.sort((a, b) => {
          const aMin = a.rooms.length > 0 ? Math.min(...a.rooms.map((r) => r.pricePerNight)) : Infinity;
          const bMin = b.rooms.length > 0 ? Math.min(...b.rooms.map((r) => r.pricePerNight)) : Infinity;
          return sortBy === 'price_asc' ? aMin - bMin : bMin - aMin;
        });
        total = all.length;
        hotels = all.slice(skip, skip + limitNum);
      } else {
        const orderBy: any = sortBy === 'stars_desc' ? { stars: 'desc' } : { name: 'asc' };
        [hotels, total] = await Promise.all([
          prisma.hotel.findMany({ where, include, orderBy, skip, take: limitNum }),
          prisma.hotel.count({ where }),
        ]);
      }

      // Formatowanie — dodaj minimalną cenę do każdego hotelu
      const formatted = hotels.map((hotel) => {
        const prices = hotel.rooms.map((r) => r.pricePerNight);
        const minRoomPrice = prices.length > 0 ? Math.min(...prices) : null;

        return {
          id: hotel.id,
          name: hotel.name,
          description: hotel.description,
          address: hotel.address,
          stars: hotel.stars,
          status: hotel.status,
          city: hotel.city,
          amenities: hotel.amenities.map((ha) => ha.amenity),
          photo: hotel.photos[0] || null,
          minPricePerNight: minRoomPrice,
        };
      });

      res.json({
        hotels: formatted,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    } catch (error) {
      console.error('Błąd pobierania hoteli:', error);
      res.status(500).json({ message: 'Błąd pobierania hoteli' });
    }
  }

  // GET /api/hotels/:id — szczegóły hotelu
  static async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const hotel = await prisma.hotel.findUnique({
        where: { id: Number(id) },
        include: {
          city: true,
          amenities: { include: { amenity: true } },
          photos: { orderBy: { orderNum: 'asc' } },
          rooms: true,
        },
      });

      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      res.json({
        ...hotel,
        amenities: hotel.amenities.map((ha) => ha.amenity),
      });
    } catch (error) {
      console.error('Błąd pobierania hotelu:', error);
      res.status(500).json({ message: 'Błąd pobierania hotelu' });
    }
  }

  // GET /api/hotels/:id/rooms — pokoje hotelu z dostępnością
  static async getRooms(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { checkIn, checkOut } = req.query;

      // Sprawdź czy hotel istnieje
      const hotel = await prisma.hotel.findUnique({ where: { id: Number(id) } });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      const rooms = await prisma.room.findMany({
        where: { hotelId: Number(id) },
        include: {
          reservations: {
            where: {
              status: { not: 'CANCELLED' },
            },
            select: {
              checkIn: true,
              checkOut: true,
              status: true,
            },
          },
        },
      });

      // Oznacz dostępność jeśli podano daty
      const result = rooms.map((room) => {
        let isAvailable = true;

        if (checkIn && checkOut) {
          const checkInDate = new Date(checkIn as string);
          const checkOutDate = new Date(checkOut as string);

          const hasConflict = room.reservations.some(
            (r) => r.checkIn < checkOutDate && r.checkOut > checkInDate
          );
          isAvailable = !hasConflict;
        }

        return {
          id: room.id,
          type: room.type,
          description: room.description,
          pricePerNight: room.pricePerNight,
          capacity: room.capacity,
          maxStay: room.maxStay,
          roomNumber: room.roomNumber,
          isAvailable,
          reservations: room.reservations,
        };
      });

      res.json(result);
    } catch (error) {
      console.error('Błąd pobierania pokoi:', error);
      res.status(500).json({ message: 'Błąd pobierania pokoi' });
    }
  }
}