// Historia rezerwacji użytkownika z paginacją i eksportem do pliku CSV.
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import type { Reservation } from '../types/reservation';
import { exportReservationsCSV } from '../services/exportService';

const ROOM_TYPE_PL: Record<string, string> = {
  SINGLE:    'Jednoosobowy',
  DOUBLE:    'Dwuosobowy',
  TRIPLE:    'Trzyosobowy',
  APARTMENT: 'Czteroosobowy',
};

const statusLabels: Record<string, { text: string; color: string }> = {
  CONFIRMED: { text: 'Potwierdzona', color: 'bg-green-100 text-green-800' },
  COMPLETED: { text: 'Zakończona', color: 'bg-gray-100 text-gray-800' },
  CANCELLED: { text: 'Anulowana', color: 'bg-red-100 text-red-800' },
};

export default function ReservationsPage() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const fetchReservations = async () => {
      setLoading(true);
      try {
        const res = await api.get<{
          reservations: Reservation[];
          pagination: { totalPages: number; total: number };
        }>('/reservations', { params: { page, limit: 10 } });
        setReservations(res.data.reservations);
        setTotalPages(res.data.pagination.totalPages);
        setTotal(res.data.pagination.total);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReservations();
  }, [page]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('pl-PL');

  const handleExportCSV = async () => {
    try {
      const res = await api.get<{ reservations: Reservation[] }>(
        '/reservations', { params: { limit: 9999 } }
      );
      const csvData = res.data.reservations.map((r) => ({
        reservationCode: r.reservationCode,
        hotelName: r.room?.hotel?.name || '',
        cityName: r.room?.hotel?.city?.name || '',
        roomType: r.room?.type || '',
        checkIn: r.checkIn,
        checkOut: r.checkOut,
        totalPrice: Number(r.totalPrice),
        status: r.status,
      }));
      exportReservationsCSV(csvData, `moje-rezerwacje-${new Date().toISOString().split('T')[0]}`);
    } catch {
      console.error('Błąd eksportu CSV');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate(-1)}
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          &larr; Wróć
        </button>

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Moje rezerwacje</h1>
          {total > 0 && (
            <button
              onClick={handleExportCSV}
              className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition"
            >
              📥 Eksportuj CSV
            </button>
          )}
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Ładowanie...</div>
        ) : reservations.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow-sm">
            <p className="text-gray-500 text-lg">Nie masz jeszcze żadnych rezerwacji</p>
            <Link to="/" className="text-blue-600 hover:underline mt-2 inline-block">
              Szukaj hoteli
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {reservations.map((res) => {
              const status = statusLabels[res.status] || { text: res.status, color: 'bg-gray-100 text-gray-800' };

              return (
                <Link
                  key={res.id}
                  to={`/reservations/${res.id}`}
                  className="bg-white rounded-lg shadow-sm p-5 flex justify-between items-center hover:shadow-md transition"
                >
                  <div>
                    <h3 className="font-semibold text-gray-800">{res.room.hotel.name}</h3>
                    <p className="text-sm text-gray-500">
                      {res.room.hotel.city.name} &bull; Pokój {res.room.roomNumber} ({ROOM_TYPE_PL[res.room.type] ?? res.room.type})
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      {formatDate(res.checkIn)} → {formatDate(res.checkOut)}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">Kod: {res.reservationCode}</p>
                  </div>

                  <div className="text-right shrink-0 ml-4">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${status.color}`}>
                      {status.text}
                    </span>
                    <p className="text-lg font-bold text-gray-800 mt-2">
                      {res.totalPrice.toFixed(2)} PLN
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`px-3 py-1.5 rounded text-sm ${
                  p === page
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}