// Karta hotelu na liście wyników — zdjęcie, nazwa, gwiazdki, udogodnienia i cena za noc.
import { Link } from 'react-router-dom';
import StarRating from './StarRating';
import type { HotelListItem } from '../types/hotel';

// Mapa ikon udogodnień → emoji (bo nie mamy prawdziwych obrazów)
const amenityIcons: Record<string, string> = {
  wifi: '📶',
  car: '🅿️',
  waves: '🏊',
  utensils: '🍽️',
  dumbbell: '💪',
  snowflake: '❄️',
  sparkles: '✨',
  bell: '🛎️',
};

interface Props {
  hotel: HotelListItem;
  checkIn?: string;
  checkOut?: string;
  guests?: string;
}

export default function HotelCard({ hotel, checkIn, checkOut, guests }: Props) {
  // Budujemy link do strony hotelu, zachowując parametry dat i gości
  const params = new URLSearchParams();
  if (checkIn) params.set('checkIn', checkIn);
  if (checkOut) params.set('checkOut', checkOut);
  if (guests) params.set('guests', guests);
  const queryString = params.toString();
  const hotelLink = `/hotels/${hotel.id}${queryString ? `?${queryString}` : ''}`;

  return (
    <Link
      to={hotelLink}
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition overflow-hidden flex flex-col md:flex-row"
    >
      {/* Zdjęcie hotelu */}
      <div className="w-full md:w-64 h-48 md:h-auto bg-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
        {hotel.photo ? (
          <img
            src={hotel.photo.url}
            alt={hotel.photo.altText || hotel.name}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              // Jeśli plik nie istnieje, pokaż emoji fallback
              (e.target as HTMLImageElement).style.display = 'none';
              (e.target as HTMLImageElement).parentElement!.innerHTML =
                '<span class="text-5xl">🏨</span>';
            }}
          />
        ) : (
          <span className="text-5xl">🏨</span>
        )}
      </div>

      {/* Info */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-semibold text-gray-800">{hotel.name}</h3>
            <StarRating stars={hotel.stars} size="sm" />
          </div>
          <p className="text-sm text-gray-500 mb-2">
            {hotel.city.name} &bull; {hotel.address}
          </p>
          <p className="text-sm text-gray-600 line-clamp-2 mb-3">
            {hotel.description}
          </p>

          {/* Udogodnienia */}
          <div className="flex flex-wrap gap-1.5">
            {hotel.amenities.map((amenity) => (
              <span
                key={amenity.id}
                className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded"
                title={amenity.name}
              >
                {amenityIcons[amenity.icon || ''] || '•'} {amenity.name}
              </span>
            ))}
          </div>
        </div>

        {/* Cena */}
        <div className="mt-3 text-right">
          {hotel.minPricePerNight !== null ? (
            <div>
              <span className="text-sm text-gray-500">od </span>
              <span className="text-xl font-bold text-blue-600">
                {hotel.minPricePerNight.toFixed(0)} PLN
              </span>
              <span className="text-sm text-gray-500"> / noc</span>
            </div>
          ) : (
            <span className="text-sm text-gray-400">Brak pokoi</span>
          )}
        </div>
      </div>
    </Link>
  );
}