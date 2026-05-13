// Kontroler administratora — CRUD hoteli, pokoi i zdjęć, zarządzanie rezerwacjami i statystyki dashboardu.
import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ReservationService } from '../services/reservationService';

// Sanityzacja nazwy do użycia jako nazwa folderu — spacje → myślniki, znaki niedozwolone usunięte
function toFolderName(name: string): string {
  return name.trim().replace(/\s+/g, '-').replace(/[<>:"\/\\|?*]/g, '');
}

// Konfiguracja multer — plik trzymany w pamięci (buffer), zapis na dysk ręcznie w addPhoto
const storage = multer.memoryStorage();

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

  // GET /api/admin/hotels — lista WSZYSTKICH hoteli (w tym UNAVAILABLE), z paginacją
  static async getAllHotels(req: Request, res: Response): Promise<void> {
    try {
      const page  = parseInt(req.query.page  as string) || 1;
      const limit = parseInt(req.query.limit as string) || 15;
      const skip  = (page - 1) * limit;

      const cityId      = req.query.cityId ? Number(req.query.cityId) : undefined;
      const stars       = req.query.stars  ? Number(req.query.stars)  : undefined;
      const statusParam = req.query.status   as string | undefined;
      const hotelName   = req.query.hotelName as string | undefined;
      const roomType    = req.query.roomType  as string | undefined;

      const where: Record<string, unknown> = {};
      if (cityId)      where.cityId = cityId;
      if (stars)       where.stars  = stars;
      if (statusParam) where.status = statusParam;
      if (hotelName)   where.name   = { contains: hotelName };
      if (roomType)    where.rooms  = { some: { type: roomType } };

      const [hotels, total] = await Promise.all([
        prisma.hotel.findMany({
          skip,
          take: limit,
          orderBy: { id: 'asc' },
          where,
          include: {
            city: true,
            rooms: true,
            amenities: { include: { amenity: true } },
          },
        }),
        prisma.hotel.count({ where }),
      ]);

      res.json({
        hotels,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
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

      const hotel = await prisma.hotel.findUnique({
        where: { id: Number(id) },
        include: { city: true },
      });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      // Oblicz stare i nowe ścieżki folderów zdjęć
      const oldCityFolder  = toFolderName(hotel.city.name);
      const oldHotelFolder = toFolderName(hotel.name);
      const oldPath = path.join(__dirname, '../../public/images/hotels', oldCityFolder, oldHotelFolder);

      let newCityFolder  = oldCityFolder;
      let newHotelFolder = oldHotelFolder;

      if (cityId && Number(cityId) !== hotel.cityId) {
        const newCity = await prisma.city.findUnique({ where: { id: Number(cityId) } });
        if (newCity) newCityFolder = toFolderName(newCity.name);
      }
      if (name && name !== hotel.name) {
        newHotelFolder = toFolderName(name);
      }

      const newPath = path.join(__dirname, '../../public/images/hotels', newCityFolder, newHotelFolder);

      // Przenieś folder na dysku PRZED zapisem do bazy
      const folderChanged = oldPath !== newPath && fs.existsSync(oldPath);
      if (folderChanged) {
        try {
          fs.mkdirSync(path.dirname(newPath), { recursive: true });
          fs.renameSync(oldPath, newPath);
        } catch {
          res.status(500).json({
            message: 'Nie można przenieść folderu zdjęć. Edycja hotelu anulowana.',
          });
          return;
        }
      }

      try {
        await prisma.$transaction(async (tx) => {
          await tx.hotel.update({
            where: { id: Number(id) },
            data: {
              ...(name        && { name }),
              ...(description && { description }),
              ...(address     && { address }),
              ...(stars       && { stars }),
              ...(cityId      && { cityId: Number(cityId) }),
            },
          });

          if (amenityIds !== undefined) {
            await tx.hotelAmenity.deleteMany({ where: { hotelId: Number(id) } });
            if (amenityIds.length > 0) {
              await tx.hotelAmenity.createMany({
                data: amenityIds.map((amenityId: number) => ({ hotelId: Number(id), amenityId })),
              });
            }
          }

          if (folderChanged) {
            const oldPrefix = `/images/hotels/${oldCityFolder}/${oldHotelFolder}/`;
            const newPrefix = `/images/hotels/${newCityFolder}/${newHotelFolder}/`;
            const photos = await tx.hotelPhoto.findMany({ where: { hotelId: Number(id) } });
            for (const photo of photos) {
              if (photo.url.startsWith(oldPrefix)) {
                await tx.hotelPhoto.update({
                  where: { id: photo.id },
                  data: { url: photo.url.replace(oldPrefix, newPrefix) },
                });
              }
            }
          }
        });
      } catch (error) {
        // Cofnij przeniesienie folderu (best-effort)
        if (folderChanged) {
          try { fs.renameSync(newPath, oldPath); } catch { /* ignoruj */ }
        }
        throw error;
      }

      const fullHotel = await prisma.hotel.findUnique({
        where: { id: Number(id) },
        include: { city: true, amenities: { include: { amenity: true } }, rooms: true },
      });

      res.json({ message: 'Hotel zaktualizowany', hotel: fullHotel });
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
            status: 'CONFIRMED',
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

  // DELETE /api/admin/hotels/:id — usuń hotel
  static async deleteHotel(req: Request, res: Response): Promise<void> {
    try {
      const hotelId = Number(req.params.id);

      const hotel = await prisma.hotel.findUnique({
        where: { id: hotelId },
        include: { city: true },
      });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      const hotelDir = path.join(
        __dirname, '../../public/images/hotels',
        toFolderName(hotel.city.name),
        toFolderName(hotel.name)
      );

      const activeReservations = await prisma.reservation.findMany({
        where: {
          room: { hotelId },
          status: 'CONFIRMED',
          checkOut: { gt: new Date() },
        },
      });
      if (activeReservations.length > 0) {
        res.status(409).json({
          message: `Nie można usunąć hotelu. Posiada ${activeReservations.length} aktywnych rezerwacji.`,
        });
        return;
      }

      await prisma.$transaction([
        prisma.hotelAmenity.deleteMany({ where: { hotelId } }),
        prisma.hotelPhoto.deleteMany({ where: { hotelId } }),
        prisma.reservation.deleteMany({ where: { room: { hotelId } } }),
        prisma.room.deleteMany({ where: { hotelId } }),
        prisma.hotel.delete({ where: { id: hotelId } }),
      ]);

      if (fs.existsSync(hotelDir)) {
        fs.rmSync(hotelDir, { recursive: true, force: true });
      }

      res.json({ message: 'Hotel usunięty' });
    } catch (error) {
      console.error('Błąd usuwania hotelu:', error);
      res.status(500).json({ message: 'Błąd usuwania hotelu' });
    }
  }

  // POST /api/admin/hotels/:id/rooms — dodaj pokój (auto-numeracja jeśli brak roomNumber)
  static async createRoom(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { type, description, pricePerNight, capacity, maxStay, roomNumber } = req.body;

      if (!type || !description || !pricePerNight || !capacity) {
        res.status(400).json({ message: 'Pola type, description, pricePerNight i capacity są wymagane' });
        return;
      }

      if (!['SINGLE', 'DOUBLE', 'TRIPLE', 'APARTMENT'].includes(type)) {
        res.status(400).json({ message: 'Typ pokoju musi być SINGLE, DOUBLE, TRIPLE lub APARTMENT' });
        return;
      }

      const CAPACITY_MAX: Record<string, number> = { SINGLE: 1, DOUBLE: 2, TRIPLE: 3, APARTMENT: 4 };
      if (Number(capacity) > CAPACITY_MAX[type]) {
        res.status(400).json({ message: `Pokój typu ${type} może pomieścić maksymalnie ${CAPACITY_MAX[type]} os.` });
        return;
      }

      if (maxStay !== undefined && (Number(maxStay) < 1 || Number(maxStay) > 14)) {
        res.status(400).json({ message: 'Maksymalny pobyt musi wynosić od 1 do 14 nocy' });
        return;
      }

      const hotel = await prisma.hotel.findUnique({ where: { id: Number(id) } });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      // Auto-numeracja: SINGLE→1xx, DOUBLE→2xx, TRIPLE→3xx, APARTMENT→4xx
      const TYPE_PREFIX: Record<string, number> = { SINGLE: 100, DOUBLE: 200, TRIPLE: 300, APARTMENT: 400 };
      let assignedRoomNumber = roomNumber;
      if (!assignedRoomNumber) {
        const prefix = TYPE_PREFIX[type];
        const existingRooms = await prisma.room.findMany({
          where: { hotelId: Number(id), type },
          select: { roomNumber: true },
        });
        const existingNums = existingRooms
          .map((r) => parseInt(r.roomNumber, 10))
          .filter((n) => !isNaN(n) && n >= prefix && n < prefix + 100);
        const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : prefix;
        assignedRoomNumber = String(maxNum + 1);
      }

      const room = await prisma.room.create({
        data: {
          type,
          description,
          pricePerNight,
          capacity,
          maxStay: maxStay || 14,
          roomNumber: assignedRoomNumber,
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

      if (type && !['SINGLE', 'DOUBLE', 'TRIPLE', 'APARTMENT'].includes(type)) {
        res.status(400).json({ message: 'Typ pokoju musi być SINGLE, DOUBLE, TRIPLE lub APARTMENT' });
        return;
      }

      const CAPACITY_MAX: Record<string, number> = { SINGLE: 1, DOUBLE: 2, TRIPLE: 3, APARTMENT: 4 };
      const resolvedType = type || room.type;
      if (capacity && Number(capacity) > CAPACITY_MAX[resolvedType]) {
        res.status(400).json({ message: `Pokój typu ${resolvedType} może pomieścić maksymalnie ${CAPACITY_MAX[resolvedType]} os.` });
        return;
      }

      if (maxStay !== undefined && (Number(maxStay) < 1 || Number(maxStay) > 14)) {
        res.status(400).json({ message: 'Maksymalny pobyt musi wynosić od 1 do 14 nocy' });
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

  // DELETE /api/admin/rooms/:id — usuń pokój
  static async deleteRoom(req: Request, res: Response): Promise<void> {
    try {
      const roomId = Number(req.params.id);

      const room = await prisma.room.findUnique({ where: { id: roomId } });
      if (!room) {
        res.status(404).json({ message: 'Pokój nie znaleziony' });
        return;
      }

      const activeReservations = await prisma.reservation.findMany({
        where: {
          roomId,
          status: 'CONFIRMED',
          checkOut: { gt: new Date() },
        },
      });
      if (activeReservations.length > 0) {
        res.status(409).json({
          message: `Nie można usunąć pokoju. Posiada ${activeReservations.length} aktywnych rezerwacji.`,
        });
        return;
      }

      await prisma.$transaction([
        prisma.reservation.deleteMany({ where: { roomId } }),
        prisma.room.delete({ where: { id: roomId } }),
      ]);

      res.json({ message: 'Pokój usunięty' });
    } catch (error) {
      console.error('Błąd usuwania pokoju:', error);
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

      const hotel = await prisma.hotel.findUnique({
        where: { id: Number(id) },
        include: { city: true },
      });
      if (!hotel) {
        res.status(404).json({ message: 'Hotel nie znaleziony' });
        return;
      }

      const ext        = path.extname(file.originalname);
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      const cityFolder  = toFolderName(hotel.city.name);
      const hotelFolder = toFolderName(hotel.name);
      const hotelDir    = path.join(__dirname, '../../public/images/hotels', cityFolder, hotelFolder);
      fs.mkdirSync(hotelDir, { recursive: true });
      fs.writeFileSync(path.join(hotelDir, uniqueName), file.buffer);

      // Policz istniejące zdjęcia, żeby ustawić orderNum
      const photoCount = await prisma.hotelPhoto.count({ where: { hotelId: Number(id) } });

      const altText = req.body.altText || `${hotel.name} - zdjęcie ${photoCount + 1}`;

      const photo = await prisma.hotelPhoto.create({
        data: {
          url: `/images/hotels/${cityFolder}/${hotelFolder}/${uniqueName}`,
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
      const { status, page = '1', limit = '20', guestSearch, hotelSearch,
              cityId, roomType, checkInFrom, checkInTo, minPrice, maxPrice } = req.query;

      const where: Record<string, unknown> = {};
      if (status && typeof status === 'string') where.status = status;

      if (guestSearch) {
        where.user = { OR: [
          { firstName: { contains: String(guestSearch) } },
          { lastName:  { contains: String(guestSearch) } },
        ]};
      }

      const hotelWhere: Record<string, unknown> = {};
      if (hotelSearch) hotelWhere.name   = { contains: String(hotelSearch) };
      if (cityId)      hotelWhere.cityId = Number(cityId);

      const roomWhere: Record<string, unknown> = {};
      if (Object.keys(hotelWhere).length) roomWhere.hotel = hotelWhere;
      if (roomType) roomWhere.type = String(roomType);
      if (Object.keys(roomWhere).length) where.room = roomWhere;

      if (checkInFrom && checkInTo) {
        where.checkIn  = { gte: new Date(String(checkInFrom)) };
        where.checkOut = { lte: new Date(String(checkInTo)) };
      } else if (checkInFrom) {
        where.checkIn = { gte: new Date(String(checkInFrom)) };
      } else if (checkInTo) {
        where.checkOut = { lte: new Date(String(checkInTo)) };
      }

      if (minPrice || maxPrice) {
        const priceFilter: Record<string, number> = {};
        if (minPrice) priceFilter.gte = Number(minPrice);
        if (maxPrice) priceFilter.lte = Number(maxPrice);
        where.totalPrice = priceFilter;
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

  static async cancelReservation(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id as string);
      if (isNaN(id)) {
        res.status(400).json({ message: 'Nieprawidłowe ID rezerwacji' });
        return;
      }
      await ReservationService.cancelByAdmin(id);
      res.json({ message: 'Rezerwacja została anulowana' });
    } catch (error: any) {
      const status = error.status || 500;
      const message = error.message || 'Błąd serwera';
      res.status(status).json({ message });
    }
  }
}