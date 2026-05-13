// Szczegóły pojedynczej rezerwacji — dane pobytu, przycisk anulacji i pobieranie vouchera PDF.
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { Reservation } from '../types/reservation';
import { generateVoucherPDF } from '../services/exportService';

export default function ReservationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { refreshUser, user } = useAuth();

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<Reservation>(`/reservations/${id}`)
      .then((res) => setReservation(res.data))
      .catch((err) => {
        console.error(err);
        setError(err.response?.data?.message || 'Błąd pobierania rezerwacji');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('pl-PL');

  const canCancel = () => {
    if (!reservation) return false;
    if (reservation.status === 'CANCELLED' || reservation.status === 'COMPLETED') return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(reservation.checkIn) > today;
  };

  const handleCancel = async () => {
    if (!confirm('Czy na pewno chcesz anulować tę rezerwację? Środki zostaną zwrócone na portfel.')) return;

    setCancelling(true);
    setError('');
    try {
      const res = await api.patch<{ reservation: Reservation }>(`/reservations/${id}/cancel`);
      setReservation(res.data.reservation);
      await refreshUser(); // odśwież saldo portfela
    } catch (err: unknown) {
        const error = err as { response?: { data?: { message?: string } } };
        setError(error.response?.data?.message || 'Błąd anulowania');
    } finally {
      setCancelling(false);
    }
  };

    const handleDownloadVoucher = () => {
    if (!reservation) return;

    generateVoucherPDF({
      reservationCode: reservation.reservationCode,
      hotelName: reservation.room.hotel.name,
      hotelAddress: reservation.room.hotel.address || '',
      cityName: reservation.room.hotel.city?.name || '',
      roomType: reservation.room.type,
      roomNumber: reservation.room.roomNumber,
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      nights: Math.ceil(
        (new Date(reservation.checkOut).getTime() - new Date(reservation.checkIn).getTime()) /
          (1000 * 60 * 60 * 24)
      ),
      totalPrice: Number(reservation.totalPrice),
      guestName: `${user?.firstName || ''} ${user?.lastName || ''}`,
      guestEmail: user?.email || '',
      status: reservation.status,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">Ładowanie...</div>
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">{error || 'Rezerwacja nie znaleziona'}</div>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    CONFIRMED: 'bg-green-100 text-green-800',
    COMPLETED: 'bg-gray-100 text-gray-800',
    CANCELLED: 'bg-red-100 text-red-800',
  };

  const statusLabels: Record<string, string> = {
    CONFIRMED: 'Potwierdzona',
    COMPLETED: 'Zakończona',
    CANCELLED: 'Anulowana',
  };

  const nights = Math.round(
    (new Date(reservation.checkOut).getTime() - new Date(reservation.checkIn).getTime()) / 86400000
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate(-1)}
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          &larr; Wróć do listy rezerwacji
        </button>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-1">
                Rezerwacja {reservation.reservationCode}
              </h1>
              <span className={`text-sm font-medium px-3 py-1 rounded-full ${statusColors[reservation.status]}`}>
                {statusLabels[reservation.status]}
              </span>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-blue-600">{reservation.totalPrice.toFixed(2)} PLN</p>
              <p className="text-xs text-gray-400">{nights} {nights === 1 ? 'noc' : 'nocy'}</p>
            </div>
          </div>

          {/* Hotel */}
          <div className="border-t border-gray-100 pt-4 mb-4">
            <h2 className="font-semibold text-gray-800 mb-2">Hotel</h2>
            <p className="text-gray-700">{reservation.room.hotel.name}</p>
            <p className="text-sm text-gray-500">{reservation.room.hotel.city.name} &bull; {reservation.room.hotel.address}</p>
          </div>

          {/* Pokój */}
          <div className="border-t border-gray-100 pt-4 mb-4">
            <h2 className="font-semibold text-gray-800 mb-2">Pokój</h2>
            <p className="text-gray-700">
              {reservation.room.type === 'SINGLE' ? 'Jednoosobowy' :
               reservation.room.type === 'DOUBLE' ? 'Dwuosobowy' :
               reservation.room.type === 'TRIPLE' ? 'Trzyosobowy' : 'Czteroosobowy'}
              {' '}&bull; Nr {reservation.room.roomNumber}
            </p>
            <p className="text-sm text-gray-500">{reservation.room.description}</p>
            <p className="text-sm text-gray-500">{reservation.room.pricePerNight.toFixed(0)} PLN / noc</p>
          </div>

          {/* Daty */}
          <div className="border-t border-gray-100 pt-4 mb-4">
            <h2 className="font-semibold text-gray-800 mb-2">Termin</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Check-in:</span>
                <p className="font-medium">{formatDate(reservation.checkIn)}</p>
              </div>
              <div>
                <span className="text-gray-500">Check-out:</span>
                <p className="font-medium">{formatDate(reservation.checkOut)}</p>
              </div>
            </div>
          </div>

          {/* Voucher PDF */}
          <div className="border-t border-gray-100 pt-4 mb-4">
            <button
              onClick={handleDownloadVoucher}
              className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition"
            >
              📄 Pobierz voucher PDF
            </button>
          </div>

          {/* Anulowanie */}
          {error && (
            <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>
          )}

          {canCancel() && (
            <div className="border-t border-gray-100 pt-4">
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="w-full bg-red-500 text-white py-2.5 rounded-lg hover:bg-red-600 transition disabled:opacity-50"
              >
                {cancelling ? 'Anulowanie...' : 'Anuluj rezerwację'}
              </button>
              <p className="text-xs text-gray-400 mt-2 text-center">
                Środki ({reservation.totalPrice.toFixed(2)} PLN) zostaną zwrócone na portfel.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}