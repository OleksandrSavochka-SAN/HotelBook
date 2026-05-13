// Strona rezerwacji — podsumowanie hotelu/pokoju/ceny i potwierdzenie płatności z portfela.
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StarRating from '../components/StarRating';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { HotelDetail, RoomGroup } from '../types/hotel';

const roomTypeLabels: Record<string, string> = {
  SINGLE: 'Pokój jednoosobowy',
  DOUBLE: 'Pokój dwuosobowy',
  TRIPLE: 'Pokój trzyosobowy',
  APARTMENT: 'Czteroosobowy',
};

const formatDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
};

interface SuccessData {
  reservationCode: string;
  roomNumber: string;
}

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  const hotelId = searchParams.get('hotelId') || '';
  const roomType = searchParams.get('roomType') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const guests = searchParams.get('guests') || '';
  const guestsNum = guests ? parseInt(guests) || 0 : 0;

  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [roomGroup, setRoomGroup] = useState<RoomGroup | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<SuccessData | null>(null);

  useEffect(() => {
    if (!hotelId || !roomType) {
      setLoading(false);
      return;
    }
    const fetchData = async () => {
      try {
        const [hotelRes, roomsRes] = await Promise.all([
          api.get<HotelDetail>(`/hotels/${hotelId}`),
          api.get<RoomGroup[]>(`/hotels/${hotelId}/rooms`, {
            params: checkIn && checkOut ? { checkIn, checkOut } : {},
          }),
        ]);
        setHotel(hotelRes.data);
        const group = roomsRes.data.find((g) => g.type === roomType) || null;
        setRoomGroup(group);
      } catch (err) {
        console.error('Błąd pobierania danych:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [hotelId, roomType, checkIn, checkOut]);

  const nights =
    checkIn && checkOut
      ? Math.max(0, Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000))
      : 0;

  const totalPrice = roomGroup ? roomGroup.pricePerNight * nights : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (roomGroup && guestsNum > 0 && guestsNum > roomGroup.capacity) {
      setError(
        `Wybrany typ pokoju mieści maksymalnie ${roomGroup.capacity} ${roomGroup.capacity === 1 ? 'osobę' : 'osoby'}. ` +
        `Nie można zarezerwować dla ${guestsNum} osób.`
      );
      return;
    }

    if (!checkIn || !checkOut) {
      setError('Brak wybranych dat. Wróć do strony hotelu i wybierz termin.');
      return;
    }
    if (nights <= 0) {
      setError('Data wyjazdu musi być późniejsza niż data przyjazdu.');
      return;
    }
    if (user && totalPrice > user.walletBalance) {
      setError(`Niewystarczające środki. Potrzebujesz ${totalPrice.toFixed(2)} PLN.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{
        message: string;
        reservation: { reservationCode: string; room: { roomNumber: string } };
      }>('/reservations', {
        hotelId: Number(hotelId),
        roomType,
        checkIn,
        checkOut,
      });

      await refreshUser();
      setSuccess({
        reservationCode: res.data.reservation.reservationCode,
        roomNumber: res.data.reservation.room.roomNumber,
      });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message || 'Błąd tworzenia rezerwacji');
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

  if (!hotel || !roomGroup || !hotelId || !roomType) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">
          Nie znaleziono danych rezerwacji.{' '}
          <button onClick={() => navigate(-1)} className="text-blue-600 underline">
            Wróć
          </button>
        </div>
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
          <p className="text-gray-600 mb-1">
            Numer rezerwacji: <strong className="text-gray-900">{success.reservationCode}</strong>
          </p>
          <p className="text-gray-600 mb-4">
            Przydzielony pokój: <strong className="text-gray-900">{success.roomNumber}</strong>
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
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-semibold text-lg text-gray-800">{hotel.name}</h2>
            <StarRating stars={hotel.stars} size="sm" />
          </div>
          <p className="text-sm text-gray-500 mb-4">
            {hotel.city.name} &bull; {hotel.address}
          </p>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="font-medium text-gray-800 mb-1">
              {roomTypeLabels[roomType] || roomType}
            </p>
            <p className="text-sm text-gray-600 mb-1">{roomGroup.description}</p>
            <p className="text-sm text-gray-500">
              Pojemność: {roomGroup.capacity} os. &bull; Maks. pobyt: {roomGroup.maxStay} nocy &bull;{' '}
              {roomGroup.pricePerNight.toFixed(0)} PLN/noc
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Numer pokoju zostanie przypisany automatycznie
            </p>
          </div>
        </div>

        {/* Termin — tylko do odczytu */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-gray-800 mb-4">Termin pobytu</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Check-in</p>
              <p className="font-semibold text-gray-800">{formatDate(checkIn)}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Check-out</p>
              <p className="font-semibold text-gray-800">{formatDate(checkOut)}</p>
            </div>
          </div>

          {nights > 0 && (
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>{roomGroup.pricePerNight.toFixed(0)} PLN × {nights} {nights === 1 ? 'noc' : 'nocy'}</span>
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
        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="font-semibold text-gray-800 mb-2">Płatność — portfel wirtualny</h2>
            <p className="text-sm text-gray-500 mb-3">
              Środki zostaną pobrane z Twojego wirtualnego portfela.
            </p>
            <div className="flex justify-between items-center bg-gray-50 rounded-lg p-3">
              <span className="text-gray-700">Saldo portfela:</span>
              <span className={`font-bold text-lg ${user && totalPrice > user.walletBalance ? 'text-red-600' : 'text-green-600'}`}>
                {user?.walletBalance.toFixed(2)} PLN
              </span>
            </div>
            {user && totalPrice > user.walletBalance && (
              <p className="text-red-600 text-sm mt-2">
                Brak wystarczających środków. Doładuj portfel w{' '}
                <button type="button" onClick={() => navigate('/profile')} className="text-blue-600 underline">
                  profilu
                </button>.
              </p>
            )}
          </div>

          {roomGroup && guestsNum > 0 && guestsNum > roomGroup.capacity && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-4">
              <p className="font-medium">Niewystarczająca pojemność pokoju</p>
              <p className="text-sm mt-1">
                Pokój typu „{roomTypeLabels[roomType] || roomType}" mieści maksymalnie{' '}
                {roomGroup.capacity} {roomGroup.capacity === 1 ? 'osobę' : 'osoby'}.
                Wróć do hotelu i wybierz odpowiedni typ pokoju lub zmniejsz liczbę gości.
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>
          )}

          <button
            type="submit"
            disabled={submitting || nights <= 0 || (guestsNum > 0 && roomGroup !== null && guestsNum > roomGroup.capacity)}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold text-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            {submitting ? 'Przetwarzanie...' : `Potwierdź rezerwację — ${totalPrice.toFixed(2)} PLN`}
          </button>
        </form>
      </main>
    </div>
  );
}
