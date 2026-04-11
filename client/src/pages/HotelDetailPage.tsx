import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StarRating from '../components/StarRating';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { HotelDetail, Room } from '../types/hotel';

const amenityIcons: Record<string, string> = {
  wifi: '📶', car: '🅿️', waves: '🏊', utensils: '🍽️',
  dumbbell: '💪', snowflake: '❄️', sparkles: '✨', bell: '🛎️',
};

const roomTypeLabels: Record<string, string> = {
  SINGLE: 'Jednoosobowy',
  DOUBLE: 'Dwuosobowy',
  APARTMENT: 'Apartament',
};

export default function HotelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';

  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Pobierz hotel
        const hotelRes = await api.get<HotelDetail>(`/hotels/${id}`);
        setHotel(hotelRes.data);

        // Pobierz pokoje z dostępnością
        const roomParams: Record<string, string> = {};
        if (checkIn) roomParams.checkIn = checkIn;
        if (checkOut) roomParams.checkOut = checkOut;

        const roomsRes = await api.get<Room[]>(`/hotels/${id}/rooms`, { params: roomParams });
        setRooms(roomsRes.data);
      } catch (err) {
        console.error('Błąd pobierania hotelu:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, checkIn, checkOut]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">Ładowanie...</div>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">Hotel nie znaleziony</div>
      </div>
    );
  }

  const handleBook = (room: Room) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const params = new URLSearchParams();
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    navigate(`/booking/${room.id}?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Nagłówek */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold text-gray-800">{hotel.name}</h1>
            <StarRating stars={hotel.stars} size="lg" />
          </div>
          <p className="text-gray-500">{hotel.city.name} &bull; {hotel.address}</p>
        </div>

        {/* Galeria (placeholder) */}
        <div className="mb-8"> 
          <div className="bg-linear-to-br from-blue-100 to-blue-200 rounded-xl h-80 flex items-center justify-center">
            <div className="text-center">
              <span className="text-6xl block mb-2">🏨</span>
              <p className="text-gray-600">
                {hotel.photos.length > 0
                  ? `${hotel.photos[selectedPhoto]?.altText || 'Zdjęcie hotelu'}`
                  : 'Brak zdjęć'}
              </p>
            </div>
          </div>

          {/* Miniatury */}
          {hotel.photos.length > 1 && (
            <div className="flex gap-2 mt-3">
              {hotel.photos.map((photo, i) => (
                <button
                  key={photo.id}
                  onClick={() => setSelectedPhoto(i)}
                  className={`w-20 h-14 rounded-lg flex items-center justify-center text-sm
                    ${i === selectedPhoto
                      ? 'bg-blue-200 ring-2 ring-blue-500'
                      : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                >
                  📷 {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lewa kolumna: opis + pokoje */}
          <div className="lg:col-span-2 space-y-6">
            {/* Opis */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-3">O hotelu</h2>
              <p className="text-gray-600 mb-4">{hotel.description}</p>

              {/* Udogodnienia */}
              <h3 className="font-medium text-gray-800 mb-2">Udogodnienia</h3>
              <div className="flex flex-wrap gap-2">
                {hotel.amenities.map((amenity) => (
                  <span
                    key={amenity.id}
                    className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-sm"
                  >
                    {amenityIcons[amenity.icon || ''] || '•'} {amenity.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Pokoje */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Pokoje</h2>

              {!checkIn || !checkOut ? (
                <p className="text-amber-600 bg-amber-50 p-3 rounded-lg mb-4 text-sm">
                  Wybierz daty pobytu, aby sprawdzić dostępność pokoi.
                </p>
              ) : null}

              <div className="space-y-4">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className={`border rounded-lg p-4 flex justify-between items-center ${
                      room.isAvailable === false
                        ? 'border-red-200 bg-red-50 opacity-60'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-800">
                          {roomTypeLabels[room.type] || room.type}
                        </h3>
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                          Pokój {room.roomNumber}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-1">{room.description}</p>
                      <p className="text-xs text-gray-400">
                        Pojemność: {room.capacity} {room.capacity === 1 ? 'osoba' : 'osoby'} &bull; Maks. pobyt: {room.maxStay} nocy
                      </p>
                    </div>

                    <div className="text-right ml-4 shrink-0">
                      <div className="text-xl font-bold text-blue-600">
                        {room.pricePerNight.toFixed(0)} PLN
                      </div>
                      <div className="text-xs text-gray-400 mb-2">za noc</div>

                      {room.isAvailable === false ? (
                        <span className="text-sm text-red-600 font-medium">Zajęty</span>
                      ) : (
                        <button
                          onClick={() => handleBook(room)}
                          className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700 transition"
                        >
                          Zarezerwuj
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Prawa kolumna: kalendarz */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3">Kalendarz dostępności</h2>
              <AvailabilityCalendar rooms={rooms} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}