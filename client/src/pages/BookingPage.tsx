import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import PolishDatePicker from '../components/PolishDatePicker';
import type { Room, HotelListItem } from '../types/hotel';

interface RoomWithHotel extends Room {
  hotel: {
    id: number;
    name: string;
    address: string;
    stars: number;
    city: { name: string };
  };
}

export default function BookingPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [room, setRoom] = useState<RoomWithHotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<string | null>(null);

  const _d = new Date();
  const today = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, '0')}-${String(_d.getDate()).padStart(2, '0')}`;

  // Pobierz dane pokoju (przez hotel)
  useEffect(() => {
    const fetchRoom = async () => {
        try {
            const hotelsRes = await api.get<{ hotels: HotelListItem[] }>('/hotels', { params: { limit: '50' } });
            for (const hotel of hotelsRes.data.hotels) {
            const roomsRes = await api.get<Room[]>(`/hotels/${hotel.id}/rooms`);
            const found = roomsRes.data.find((r) => r.id === Number(roomId));
            if (found) {
                setRoom({
                ...found,
                hotel: {
                    id: hotel.id,
                    name: hotel.name,
                    address: hotel.address,
                    stars: hotel.stars,
                    city: hotel.city,
                },
                });
                break;
            }
            }
        } catch (err) {
            console.error('Błąd pobierania pokoju:', err);
        } finally {
            setLoading(false);
        }
        };

    fetchRoom();
  }, [roomId]);

  // Oblicz liczbę nocy i cenę
  const nights =
    checkIn && checkOut
      ? Math.max(
          0,
          Math.round(
            (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000
          )
        )
      : 0;

  const totalPrice = room ? room.pricePerNight * nights : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!checkIn || !checkOut) {
      setError('Wybierz daty pobytu');
      return;
    }

    if (nights <= 0) {
      setError('Data wyjazdu musi być późniejsza niż data przyjazdu');
      return;
    }

    if (user && totalPrice > user.walletBalance) {
      setError(`Niewystarczające środki. Potrzebujesz ${totalPrice.toFixed(2)} PLN.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ message: string; reservation: { reservationCode: string } }>(
        '/reservations',
        {
          roomId: Number(roomId),
          checkIn,
          checkOut,
        }
      );

      setSuccess(res.data.reservation.reservationCode);
      await refreshUser(); // odśwież saldo portfela
    } catch (err: unknown) {
        const error = err as { response?: { data?: { message?: string } } };
        setError(error.response?.data?.message || 'Błąd tworzenia rezerwacji');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">Ładowanie...</div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">Pokój nie znaleziony</div>
      </div>
    );
  }

  // Widok sukcesu
  if (success) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-lg mx-auto mt-16 bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-2xl font-bold text-green-700 mb-2">Rezerwacja potwierdzona!</h1>
          <p className="text-gray-600 mb-4">
            Numer rezerwacji: <strong className="text-gray-900">{success}</strong>
          </p>
          <p className="text-gray-500 text-sm mb-6">
            Potwierdzenie zostało wysłane na Twój adres e-mail.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/reservations')}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              Moje rezerwacje
            </button>
            <button
              onClick={() => navigate('/')}
              className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 transition"
            >
              Strona główna
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate(-1)}
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          &larr; Wróć do hotelu
        </button>

        <h1 className="text-2xl font-bold text-gray-800 mb-6">Podsumowanie rezerwacji</h1>

        {/* Info o hotelu i pokoju */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-lg text-gray-800">{room.hotel.name}</h2>
          <p className="text-sm text-gray-500 mb-3">
            {room.hotel.city.name} &bull; {room.hotel.address}
          </p>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="font-medium text-gray-800">
              {room.type === 'SINGLE' ? 'Pokój jednoosobowy' :
               room.type === 'DOUBLE' ? 'Pokój dwuosobowy' :
               room.type === 'TRIPLE' ? 'Pokój trzyosobowy' : 'Apartament'}
              {' '}&bull; Pokój {room.roomNumber}
            </p>
            <p className="text-sm text-gray-600">{room.description}</p>
            <p className="text-sm text-gray-500 mt-1">
              Pojemność: {room.capacity} os. &bull; Maks. pobyt: {room.maxStay} nocy &bull; {room.pricePerNight.toFixed(0)} PLN/noc
            </p>
          </div>
        </div>

        {/* Formularz dat */}
        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="font-semibold text-gray-800 mb-4">Termin pobytu</h2>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-in</label>
                <PolishDatePicker
                  value={checkIn}
                  onChange={(v) => { setCheckIn(v); if (checkOut && v >= checkOut) setCheckOut(''); }}
                  min={today}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Check-out</label>
                <PolishDatePicker
                  value={checkOut}
                  onChange={setCheckOut}
                  min={checkIn || today}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {nights > 0 && (
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>{room.pricePerNight.toFixed(0)} PLN × {nights} {nights === 1 ? 'noc' : 'nocy'}</span>
                  <span>{totalPrice.toFixed(2)} PLN</span>
                </div>
                <div className="flex justify-between font-bold text-lg text-gray-800 border-t border-blue-200 pt-2 mt-2">
                  <span>Łącznie</span>
                  <span>{totalPrice.toFixed(2)} PLN</span>
                </div>
              </div>
            )}
          </div>

          {/* Portfel */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="font-semibold text-gray-800 mb-2">Płatność — portfel wirtualny</h2>
            <p className="text-sm text-gray-500 mb-3">
              Środki zostaną pobrane z Twojego wirtualnego portfela.
            </p>
            <div className="flex justify-between items-center bg-gray-50 rounded-lg p-3">
              <span className="text-gray-700">Saldo portfela:</span>
              <span className={`font-bold text-lg ${
                user && totalPrice > user.walletBalance ? 'text-red-600' : 'text-green-600'
              }`}>
                {user?.walletBalance.toFixed(2)} PLN
              </span>
            </div>

            {user && totalPrice > user.walletBalance && (
              <p className="text-red-600 text-sm mt-2">
                Brak wystarczających środków. Doładuj portfel w{' '}
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="text-blue-600 underline"
                >
                  profilu
                </button>.
              </p>
            )}
          </div>

          {error && (
            <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>
          )}

          <button
            type="submit"
            disabled={submitting || nights <= 0}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold text-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            {submitting ? 'Przetwarzanie...' : `Potwierdź rezerwację — ${totalPrice.toFixed(2)} PLN`}
          </button>
        </form>
      </main>
    </div>
  );
}