import axios from 'axios';
import prisma from '../utils/prisma';

const SCORING_URL = process.env.SCORING_SERVICE_URL || 'http://localhost:3001';

interface ScoringHotel {
  id: number;
  name: string;
  stars: number;
  'min-price': number;
  amenities: string[];
  'reservations-count': number;
  'city-id': number;
}

export async function getRecommendations(userId?: number, topN = 5) {
  // 1. Pobierz hotele aktywne z minimalną ceną i liczbą rezerwacji
  const hotels = await prisma.hotel.findMany({
    where: { status: 'ACTIVE' },
    include: {
      amenities: { include: { amenity: true } },
      rooms: { select: { pricePerNight: true, reservations: { select: { id: true } } } },
    },
  });

  // 2. Przekształć do formatu Clojure (klucze z myślnikami)
  const scoringHotels: ScoringHotel[] = hotels
    .filter((h) => h.rooms.length > 0)
    .map((h) => ({
      id: h.id,
      name: h.name,
      stars: h.stars,
      'min-price': Math.min(...h.rooms.map((r) => r.pricePerNight)),
      amenities: h.amenities.map((a) => a.amenity.name),
      'reservations-count': h.rooms.reduce(
        (sum, r) => sum + r.reservations.length, 0
      ),
      'city-id': h.cityId,
    }));

  // 3. Preferencje użytkownika (jeśli zalogowany)
  let preferences = {};
  if (userId) {
    const userReservations = await prisma.reservation.findMany({
      where: { userId, status: { not: 'CANCELLED' } },
      include: { room: { include: { hotel: { include: {
        amenities: { include: { amenity: true } } } } } } },
    });

    const userCities = [...new Set(userReservations.map((r) => r.room.hotel.cityId))];
    const userAmenities = [...new Set(
      userReservations.flatMap((r) =>
        r.room.hotel.amenities.map((a) => a.amenity.name)
      )
    )];

    preferences = {
      'preferred-amenities': userAmenities,
      'user-cities': userCities,
    };
  }

  // 4. Wywołanie mikroserwisu Clojure
  const response = await axios.post(
    `${SCORING_URL}/api/score`,
    { hotels: scoringHotels, preferences, topN },
    { timeout: 5000 }
  );

  const recommendations = response.data.recommendations || [];

  // 5. Wzbogać wynik o pełne dane hoteli (miasto, zdjęcia itd.)
  const ids = recommendations.map((r: any) => r.id);
  const fullHotels = await prisma.hotel.findMany({
    where: { id: { in: ids } },
    include: {
      city: true,
      amenities: { include: { amenity: true } },
      photos: { orderBy: { orderNum: 'asc' }, take: 1 },
      rooms: { select: { pricePerNight: true } },
    },
  });

  // 6. Zachowaj kolejność z Clojure + dodaj score
  return recommendations.map((r: any) => {
    const full = fullHotels.find((h) => h.id === r.id);
    return {
      ...full,
      score: Number(r.score.toFixed(3)),
      minRoomPrice: full ? Math.min(...full.rooms.map((x) => x.pricePerNight)) : 0,
    };
  });
}