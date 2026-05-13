// Serwis rekomendacji — przygotowuje dane hoteli i wywołuje mikroserwis Clojure POST /api/score.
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

// Pobiera hotele, buduje preferencje użytkownika i zwraca top-N rekomendacji ze scoring service.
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
  let preferences: any = {};
  let userReservations: any[] = [];

  if (userId) {
    userReservations = await prisma.reservation.findMany({
      where: { userId, status: { not: 'CANCELLED' } },
      include: { room: { include: { hotel: { include: {
        amenities: { include: { amenity: true } } } } } } },
    });

    if (userReservations.length > 0) {
      const userCities = [...new Set(userReservations.map((r) => r.room.hotel.cityId))];
      const userAmenities = [...new Set(
        userReservations.flatMap((r) =>
          r.room.hotel.amenities.map((a: any) => a.amenity.name)
        )
      )];

      preferences = {
        'preferred-amenities': userAmenities,
        'user-cities': userCities,
      };
    } else {
      // Zalogowany bez historii — inne wagi: gwiazdki + udogodnienia ważniejsze niż cena
      preferences = {
        'preferred-amenities': [],
        'user-cities': [],
        weights: { stars: 0.40, price: 0.20, amenities: 0.30, popularity: 0.10, history: 0.0 },
      };
    }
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

  // 6. Zachowaj kolejność z Clojure + sformatuj jak /api/hotels
  const formattedHotels = recommendations.map((r: any) => {
    const full = fullHotels.find((h) => h.id === r.id);
    if (!full) return null;

    const prices = full.rooms.map((rm) => rm.pricePerNight);
    const minPrice = prices.length > 0 ? Math.min(...prices) : null;

    return {
      id: full.id,
      name: full.name,
      description: full.description,
      address: full.address,
      stars: full.stars,
      status: full.status,
      city: full.city,
      amenities: full.amenities.map((ha) => ha.amenity),
      photo: full.photos[0] || null,
      minPricePerNight: minPrice,
      score: Number(r.score.toFixed(3)),
    };
  }).filter(Boolean);

  // 7. Zwróć z flagami personalizacji
  const personalized = !!userId;
  const hasHistory = userReservations.length > 0;
  return { hotels: formattedHotels, personalized, hasHistory };
}