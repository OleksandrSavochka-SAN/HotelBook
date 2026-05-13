// Scheduler zadań (node-cron) — co godzinę zamyka wygasłe rezerwacje i wysyła przypomnienia check-in.
import cron from 'node-cron';
import prisma from '../utils/prisma';
import { sendCheckInReminder } from './emailService';

// Oznacza jako COMPLETED wszystkie rezerwacje CONFIRMED, których data check-out już minęła.
async function completeExpiredReservations(): Promise<void> {
  const now = new Date();
  const result = await prisma.reservation.updateMany({
    where: {
      status: 'CONFIRMED',
      checkOut: { lt: now },
    },
    data: { status: 'COMPLETED' },
  });
  if (result.count > 0) {
    console.log(`[Scheduler] Zakończono ${result.count} wygasłych rezerwacji → COMPLETED`);
  }
}

// Uruchamia oba cronjobsy i wywołuje completeExpiredReservations natychmiast przy starcie serwera.
export function startScheduler(): void {
  // Natychmiastowe wywołanie przy starcie — naprawa istniejących przeterminowanych rezerwacji
  completeExpiredReservations().catch(console.error);

  // Co godzinę zamykaj rezerwacje po dacie check-out
  cron.schedule('0 * * * *', () => {
    completeExpiredReservations().catch(console.error);
  });

  // Co godzinę sprawdzaj rezerwacje z check-in w ciągu 24h
  cron.schedule('0 * * * *', async () => {
    console.log('[Scheduler] Sprawdzam rezerwacje z check-in w ciągu 24h...');

    try {
      const now = new Date();
      const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      // Znajdź rezerwacje CONFIRMED z check-in w ciągu następnych 24h
      const upcomingReservations = await prisma.reservation.findMany({
        where: {
          status: 'CONFIRMED',
          checkIn: {
            gte: now,
            lte: in24h,
          },
          reminderSent: false,
        },
        include: {
          user: { select: { email: true, firstName: true } },
          room: {
            select: {
              type: true,
              hotel: {
                select: {
                  name: true,
                  address: true,
                },
              },
            },
          },
        },
      });

      console.log(`[Scheduler] Znaleziono ${upcomingReservations.length} rezerwacji do przypomnienia`);

      for (const reservation of upcomingReservations) {
        try {
          await sendCheckInReminder({
            to: reservation.user.email,
            reservationCode: reservation.reservationCode,
            hotelName: reservation.room.hotel.name,
            hotelAddress: reservation.room.hotel.address,
            roomType: reservation.room.type,
            checkIn: reservation.checkIn,
            checkOut: reservation.checkOut,
          });

          // Oznacz, że przypomnienie zostało wysłane
          await prisma.reservation.update({
            where: { id: reservation.id },
            data: { reminderSent: true },
          });

          console.log(`[Scheduler] Przypomnienie wysłane dla rezerwacji ${reservation.reservationCode}`);
        } catch (error) {
          console.error(`[Scheduler] Błąd wysyłki dla ${reservation.reservationCode}:`, error);
        }
      }
    } catch (error) {
      console.error('[Scheduler] Błąd sprawdzania rezerwacji:', error);
    }
  });

  console.log('[Scheduler] Cron joby uruchomione — sprawdzanie co godzinę');
}