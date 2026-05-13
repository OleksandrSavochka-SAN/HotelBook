// Zarządzanie hotelami — tabela z filtrowaniem, zmianą statusu, usuwaniem i eksportem Excel.
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminLayout from '../../components/AdminLayout';
import { exportAdminHotelsExcel } from '../../services/exportService';

interface AdminHotel {
  id: number;
  name: string;
  stars: number;
  status: string;
  city: { id: number; name: string };
  rooms: { id: number }[];
  amenities: { amenity: { id: number; name: string; icon: string } }[];
}

interface City {
  id: number;
  name: string;
}

interface FilterState {
  hotelName: string;
  cityId: string;
  stars: string;
  roomType: string;
  status: string;
}

const EMPTY_FILTERS: FilterState = { hotelName: '', cityId: '', stars: '', roomType: '', status: '' };

function loadHotelsFilters() {
  try {
    const s = sessionStorage.getItem('adminHotelsFilters');
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

export default function AdminHotelsPage() {
  const navigate = useNavigate();
  const [hotels, setHotels] = useState<AdminHotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const saved = loadHotelsFilters();
  const [page, setPage] = useState<number>(saved?.page ?? 1);
  const [totalPages, setTotalPages] = useState(1);
  const [cities, setCities] = useState<City[]>([]);
  const [draft, setDraft] = useState<FilterState>(saved?.draft ?? EMPTY_FILTERS);
  const [applied, setApplied] = useState<FilterState>(saved?.applied ?? EMPTY_FILTERS);

  useEffect(() => {
    api.get<City[]>('/cities').then(r => setCities(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    sessionStorage.setItem('adminHotelsFilters', JSON.stringify({ draft, applied, page }));
  }, [draft, applied, page]);

  useEffect(() => {
    const fetchHotels = async () => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = { page, limit: 15 };
        if (applied.hotelName) params.hotelName = applied.hotelName;
        if (applied.cityId)   params.cityId    = applied.cityId;
        if (applied.stars)    params.stars     = applied.stars;
        if (applied.roomType) params.roomType  = applied.roomType;
        if (applied.status)   params.status    = applied.status;

        const response = await api.get<{ hotels: AdminHotel[]; pagination: { totalPages: number } }>(
          '/admin/hotels', { params }
        );
        setHotels(response.data.hotels);
        setTotalPages(response.data.pagination.totalPages);
      } catch {
        console.error('Błąd pobierania hoteli');
      } finally {
        setLoading(false);
      }
    };
    fetchHotels();
  }, [page, applied]);

  function applyFilters() {
    setApplied({ ...draft });
    setPage(1);
  }

  function clearFilters() {
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  }

  const isFiltered = Object.values(applied).some(v => v !== '');

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const params: Record<string, string | number> = { page: 1, limit: 9999 };
      if (applied.hotelName) params.hotelName = applied.hotelName;
      if (applied.cityId)    params.cityId    = applied.cityId;
      if (applied.stars)     params.stars     = applied.stars;
      if (applied.roomType)  params.roomType  = applied.roomType;
      if (applied.status)    params.status    = applied.status;
      const res = await api.get<{ hotels: AdminHotel[] }>('/admin/hotels', { params });
      const date = new Date().toISOString().split('T')[0];
      exportAdminHotelsExcel(res.data.hotels, `hotele-${date}`);
    } catch {
      alert('Błąd eksportu danych.');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (hotelId: number) => {
    try {
      await api.delete(`/admin/hotels/${hotelId}`);
      setDeleteConfirmId(null);
      setApplied(a => ({ ...a })); // trigger refetch
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Błąd usuwania hotelu');
    }
  };

  const toggleStatus = async (hotelId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'UNAVAILABLE' : 'ACTIVE';
    try {
      await api.patch(`/admin/hotels/${hotelId}/status`, { status: newStatus });
      setApplied(a => ({ ...a })); // trigger refetch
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
        <div className="flex gap-3">
          <button
            onClick={handleExportExcel}
            disabled={exporting}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition disabled:opacity-50"
          >
            {exporting ? 'Eksportowanie…' : '📥 Eksportuj Excel'}
          </button>
          <Link
            to="/admin/hotels/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            + Dodaj hotel
          </Link>
        </div>
      </div>

      {/* Panel filtrów */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Nazwa hotelu</label>
            <input
              type="text"
              value={draft.hotelName}
              onChange={e => setDraft(d => ({ ...d, hotelName: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && applyFilters()}
              placeholder="np. Hotel Praga"
              className="border border-gray-300 rounded px-3 py-1.5 text-sm min-w-40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Miasto</label>
            <select
              value={draft.cityId}
              onChange={e => setDraft(d => ({ ...d, cityId: e.target.value }))}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm min-w-40"
            >
              <option value="">Wszystkie miasta</option>
              {cities.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Gwiazdki</label>
            <select
              value={draft.stars}
              onChange={e => setDraft(d => ({ ...d, stars: e.target.value }))}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              <option value="">Wszystkie</option>
              {[1, 2, 3, 4, 5].map(n => (
                <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Pokoje (typ)</label>
            <select
              value={draft.roomType}
              onChange={e => setDraft(d => ({ ...d, roomType: e.target.value }))}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              <option value="">Wszystkie typy</option>
              <option value="SINGLE">Jednoosobowy</option>
              <option value="DOUBLE">Dwuosobowy</option>
              <option value="TRIPLE">Trzyosobowy</option>
              <option value="APARTMENT">Czteroosobowy</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
            <select
              value={draft.status}
              onChange={e => setDraft(d => ({ ...d, status: e.target.value }))}
              className="border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              <option value="">Wszystkie</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="UNAVAILABLE">UNAVAILABLE</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              onClick={applyFilters}
              className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700 transition"
            >
              Szukaj
            </button>
            {isFiltered && (
              <button
                onClick={clearFilters}
                className="bg-gray-100 text-gray-600 px-4 py-1.5 rounded text-sm hover:bg-gray-200 transition"
              >
                Wyczyść filtry
              </button>
            )}
          </div>
        </div>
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
              {hotels.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-gray-400">
                    Brak hoteli spełniających kryteria wyszukiwania
                  </td>
                </tr>
              ) : hotels.map((hotel) => (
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
