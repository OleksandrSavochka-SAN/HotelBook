import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminLayout from '../../components/AdminLayout';
import type { AdminReservation } from '../../types/admin';

export default function AdminReservationsPage() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<AdminReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = { page, limit: 15 };
        if (statusFilter) params.status = statusFilter;

        const response = await api.get('/admin/reservations', { params });
        setReservations(response.data.reservations);
        setTotalPages(response.data.pagination.totalPages);
      } catch {
        console.error('Błąd pobierania rezerwacji');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [page, statusFilter]);

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      CONFIRMED: 'bg-green-100 text-green-700',
      COMPLETED: 'bg-blue-100 text-blue-700',
      CANCELLED: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-700'}`}>
        {status}
      </span>
    );
  };

  return (
    <AdminLayout>
      <button
        onClick={() => navigate(-1)}
        className="text-blue-600 hover:underline text-sm mb-4 inline-block"
      >
        &larr; Wróć
      </button>

      <h1 className="text-2xl font-bold text-gray-800 mb-6">Wszystkie rezerwacje</h1>

      {/* Filtr statusu */}
      <div className="mb-4 flex gap-2">
        {['', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((status) => (
          <button
            key={status}
            onClick={() => { setStatusFilter(status); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              statusFilter === status
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {status || 'Wszystkie'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-gray-500">Ładowanie...</p>
      ) : (
        <>
          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Kod</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Gość</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Hotel</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Pokój</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Daty</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Kwota</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{r.reservationCode}</td>
                    <td className="px-4 py-3">
                      <div className="text-gray-800">{r.user.firstName} {r.user.lastName}</div>
                      <div className="text-gray-400 text-xs">{r.user.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-gray-800">{r.room.hotel.name}</div>
                      <div className="text-gray-400 text-xs">{r.room.hotel.city.name}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {r.room.type} #{r.room.roomNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {new Date(r.checkIn).toLocaleDateString('pl-PL')} — {new Date(r.checkOut).toLocaleDateString('pl-PL')}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {Number(r.totalPrice).toFixed(2)} PLN
                    </td>
                    <td className="px-4 py-3">{statusBadge(r.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginacja */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`px-3 py-1 rounded text-sm ${
                    page === p ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border hover:bg-gray-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
}