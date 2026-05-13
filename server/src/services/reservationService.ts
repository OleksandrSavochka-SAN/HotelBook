// Serwis rezerwacji — tworzenie (transakcja + portfel), anulowanie i powiadomienia e-mail.
import prisma from '../utils/prisma';
import crypto from 'crypto';
import { sendReservationConfirmation, sendReservationCancellation } from './emailService';

export class ReservationService {

  // Generuje unikalny kod rezerwacji w formacie HB-YYYY-XXXXXX.
  static generateCode(): string {
    const year = new Date().getFullYear();
    const random = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `HB-${year}-${random}`;
  }

  static async create(userId: number, data: { hotelId: number; roomType: string; checkIn: string; checkOut: string }) {
    const checkInDate = new Date(data.checkIn);
    const checkOutDate = new Date(data.checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Walidacja dat
    if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
      throw { status: 400, message: 'Nieprawidłowy format dat' };
    }
    if (checkInDate < today) {
      throw { status: 400, message: 'Data check-in nie może być w przeszłości' };
    }
    if (checkInDate >= checkOutDate) {
      throw { status: 400, message: 'Data check-out musi być późniejsza niż check-in' };
    }

    // Walidacja typu pokoju
    const validTypes = ['SINGLE', 'DOUBLE', 'TRIPLE', 'APARTMENT'];
    if (!validTypes.includes(data.roomType)) {
      throw { status: 400, message: 'Nieprawidłowy typ pokoju' };
    }

    // Oblicz liczbę nocy
    const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / 86400000);

    // Pobierz hotel
    const hotel = await prisma.hotel.findUnique({ where: { id: data.hotelId } });
    if (!hotel) {
      throw { status: 404, message: 'Hotel nie znaleziony' };
    }
    if (hotel.status !== 'ACTIVE') {
      throw { status: 400, message: 'Hotel jest obecnie niedostępny' };
    }

    // Pobierz wszystkie pokoje danego typu w hotelu z ich rezerwacjami
    const candidates = await prisma.room.findMany({
      where: { hotelId: data.hotelId, type: data.roomType as any },
      include: {
        reservations: {
          where: { status: { not: 'CANCELLED' } },
          select: { checkIn: true, checkOut: true },
        },
      },
      orderBy: { roomNumber: 'asc' },
    });

    if (candidates.length === 0) {
      throw { status: 404, message: 'Hotel nie posiada pokoi wybranego typu' };
    }

    // Znajdź pierwszy wolny pokój
    const room = candidates.find((r) =>
      !r.reservations.some((res) => res.checkIn < checkOutDate && res.checkOut > checkInDate)
    );

    if (!room) {
      throw { status: 409, message: 'Brak dostępnych pokoi wybranego typu w podanym terminie' };
    }

    // Sprawdź maxStay
    if (nights > room.maxStay) {
      throw { status: 400, message: `Maksymalny pobyt to ${room.maxStay} nocy` };
    }

    // Oblicz cenę
    const totalPrice = room.pricePerNight * nights;

    // Sprawdź portfel
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw { status: 404, message: 'Użytkownik nie znaleziony' };
    }
    if (user.walletBalance < totalPrice) {
      throw { status: 400, message: `Niewystarczające środki. Potrzebujesz ${totalPrice.toFixed(2)} PLN, masz ${user.walletBalance.toFixed(2)} PLN` };
    }

    // Transakcja: utwórz rezerwację + pobierz środki
    const reservation = await prisma.$transaction(async (tx) => {
      const newReservation = await tx.reservation.create({
        data: {
          checkIn: checkInDate,
          checkOut: checkOutDate,
          totalPrice,
          status: 'CONFIRMED',
          reservationCode: ReservationService.generateCode(),
          userId,
          roomId: room.id,
        },
        include: {
          room: { include: { hotel: { include: { city: true } } } },
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { walletBalance: { decrement: totalPrice } },
      });

      return newReservation;
    });

    // Wyślij e-mail (fire-and-forget)
    const userForEmail = await prisma.user.findUnique({ where: { id: userId } });
    sendReservationConfirmation({
      to: userForEmail!.email,
      reservationCode: reservation.reservationCode,
      hotelName: reservation.room.hotel.name,
      roomType: reservation.room.type,
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      totalPrice: reservation.totalPrice,
    }).catch(console.error);

    return reservation;
  }

  // Zwraca stronicowaną listę rezerwacji użytkownika.
  static async getByUserId(userId: number, skip = 0, take = 10) {
    return prisma.reservation.findMany({
      where: { userId },
      include: {
        room: { include: { hotel: { include: { city: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  // Zlicza łączną liczbę rezerwacji użytkownika (potrzebne do paginacji).
  static async countByUserId(userId: number) {
    return prisma.reservation.count({ where: { userId } });
  }

  // Pobiera rezerwację po ID — sprawdza, czy należy do bieżącego użytkownika.
  static async getById(id: number, userId: number) {
    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: {
        room: { include: { hotel: { include: { city: true, photos: { take: 1 } } } } },
      },
    });

    if (!reservation) {
      throw { status: 404, message: 'Rezerwacja nie znaleziona' };
    }
    if (reservation.userId !== userId) {
      throw { status: 403, message: 'Brak dostępu do tej rezerwacji' };
    }

    return reservation;
  }

  static async cancel(id: number, userId: number) {
    const reservation = await prisma.reservation.findUnique({ where: { id } });

    if (!reservation) {
      throw { status: 404, message: 'Rezerwacja nie znaleziona' };
    }
    if (reservation.userId !== userId) {
      throw { status: 403, message: 'Brak dostępu do tej rezerwacji' };
    }
    if (reservation.status === 'CANCELLED') {
      throw { status: 400, message: 'Rezerwacja jest już anulowana' };
    }
    if (reservation.status === 'COMPLETED') {
      throw { status: 400, message: 'Nie można anulować zakończonej rezerwacji' };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (reservation.checkIn <= today) {
      throw { status: 400, message: 'Nie można anulować rezerwacji po dacie check-in' };
    }

    // Transakcja: anuluj + zwróć środki
    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.reservation.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: {
          room: { include: { hotel: { include: { city: true } } } },
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { walletBalance: { increment: reservation.totalPrice } },
      });

      return cancelled;
    });
    // Wyślij e-mail (fire-and-forget)
    const userForEmail = await prisma.user.findUnique({ where: { id: userId } });
    sendReservationCancellation({
      to: userForEmail!.email,
      reservationCode: updated.reservationCode,
      hotelName: updated.room.hotel.name,
      totalPrice: updated.totalPrice,
    }).catch(console.error);

    return updated;
  }

  // Anuluje rezerwację przez administratora i zwraca środki na portfel użytkownika.
  static async cancelByAdmin(reservationId: number) {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        user: true,
        room: { include: { hotel: true } },
      },
    });

    if (!reservation) {
      throw { status: 404, message: 'Rezerwacja nie znaleziona' };
    }
    if (reservation.status === 'CANCELLED') {
      throw { status: 400, message: 'Rezerwacja jest już anulowana' };
    }
    if (reservation.status === 'COMPLETED') {
      throw { status: 400, message: 'Nie można anulować zakończonej rezerwacji' };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.reservation.update({
        where: { id: reservationId },
        data: { status: 'CANCELLED' },
        include: {
          room: { include: { hotel: true } },
        },
      });

      await tx.user.update({
        where: { id: reservation.userId },
        data: { walletBalance: { increment: reservation.totalPrice } },
      });

      return cancelled;
    });

    sendReservationCancellation({
      to: reservation.user.email,
      reservationCode: reservation.reservationCode,
      hotelName: reservation.room.hotel.name,
      totalPrice: Number(reservation.totalPrice),
      cancelledByAdmin: true,
    }).catch(console.error);

    return updated;
  }
}