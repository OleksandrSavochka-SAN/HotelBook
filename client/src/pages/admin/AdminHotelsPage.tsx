import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminLayout from '../../components/AdminLayout';

interface AdminHotel {
  id: number;
  name: string;
  stars: number;
  status: string;
  city: { id: number; name: string };
  rooms: { id: number }[];
  amenities: { amenity: { id: number; name: string; icon: string } }[];
}

export default function AdminHotelsPage() {
  const navigate = useNavigate();
  const [hotels, setHotels] = useState<AdminHotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchHotels = async () => {
    try {
      const response = await api.get<{ hotels: AdminHotel[]; pagination: { totalPages: number } }>(
        '/admin/hotels', { params: { page, limit: 15 } }
      );
      setHotels(response.data.hotels);
      setTotalPages(response.data.pagination.totalPages);
    } catch {
      console.error('Błąd pobierania hoteli');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHotels();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleDelete = async (hotelId: number) => {
    try {
      await api.delete(`/admin/hotels/${hotelId}`);
      setDeleteConfirmId(null);
      fetchHotels();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Błąd usuwania hotelu');
    }
  };

  const toggleStatus = async (hotelId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'UNAVAILABLE' : 'ACTIVE';
    try {
      await api.patch(`/admin/hotels/${hotelId}/status`, { status: newStatus });
      fetchHotels();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Błąd zmiany statusu');
    }
  };

  return (
    <AdminLayout>
      <button
        onClick={() => navigate(-1)}
        className="text-blue-600 hover:underline text-sm mb-4 inline-block"
      >
        &larr; Wróć
      </button>

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Zarządzanie hotelami</h1>
        <Link
          to="/admin/hotels/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
        >
          + Dodaj hotel
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-500">Ładowanie...</p>
      ) : (
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">ID</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Nazwa</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Miasto</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Gwiazdki</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Pokoje</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Akcje</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {hotels.map((hotel) => (
                <tr key={hotel.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500">{hotel.id}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{hotel.name}</td>
                  <td className="px-4 py-3 text-gray-600">{hotel.city?.name || '—'}</td>
                  <td className="px-4 py-3 text-yellow-500">{'★'.repeat(hotel.stars)}</td>
                  <td className="px-4 py-3 text-gray-600">{hotel.rooms?.length || 0}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        hotel.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {hotel.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Link
                        to={`/admin/hotels/${hotel.id}/edit`}
                        className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                      >
                        Edytuj
                      </Link>
                      <button
                        onClick={() => toggleStatus(hotel.id, hotel.status || 'ACTIVE')}
                        className={`text-xs font-medium ${
                          hotel.status === 'ACTIVE'
                            ? 'text-red-600 hover:text-red-800'
                            : 'text-green-600 hover:text-green-800'
                        }`}
                      >
                        {hotel.status === 'ACTIVE' ? 'Dezaktywuj' : 'Aktywuj'}
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(hotel.id)}
                        className="text-xs font-medium text-gray-500 hover:text-red-700"
                      >
                        Usuń
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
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

      {deleteConfirmId !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full mx-4">
            <h2 className="text-lg font-bold text-gray-800 mb-2">Usuń hotel</h2>
            <p className="text-gray-600 mb-6 text-sm">
              Tej operacji nie można cofnąć. Zostaną usunięte wszystkie pokoje
              i historyczne rezerwacje tego hotelu.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50"
              >
                Anuluj
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                Usuń hotel
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}