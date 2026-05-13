// Zarządzanie rezerwacjami — filtry zaawansowane, tabela, anulowanie i eksport Excel.
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminLayout from '../../components/AdminLayout';
import PolishDatePicker from '../../components/PolishDatePicker';
import type { AdminReservation } from '../../types/admin';
import { exportAdminReservationsExcel } from '../../services/exportService';

interface City {
  id: number;
  name: string;
}

interface FilterState {
  guestSearch: string;
  hotelSearch: string;
  cityId: string;
  roomType: string;
  checkInFrom: string;
  checkInTo: string;
  minPrice: string;
  maxPrice: string;
}

const EMPTY_FILTERS: FilterState = {
  guestSearch: '', hotelSearch: '', cityId: '', roomType: '',
  checkInFrom: '', checkInTo: '', minPrice: '', maxPrice: '',
};

const ROOM_TYPE_PL: Record<string, string> = {
  SINGLE:    'Jednoosobowy',
  DOUBLE:    'Dwuosobowy',
  TRIPLE:    'Trzyosobowy',
  APARTMENT: 'Czteroosobowy',
};

function loadReservationsFilters() {
  try {
    const s = sessionStorage.getItem('adminReservationsFilters');
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

export default function AdminReservationsPage() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<AdminReservation[]>([]);
  const [loading, setLoading] = useState(true);
  const savedR = loadReservationsFilters();
  const [page, setPage] = useState<number>(savedR?.page ?? 1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>(savedR?.statusFilter ?? '');
  const [draft, setDraft] = useState<FilterState>(savedR?.draft ?? EMPTY_FILTERS);
  const [applied, setApplied] = useState<FilterState>(savedR?.applied ?? EMPTY_FILTERS);
  const [cities, setCities] = useState<City[]>([]);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api.get<City[]>('/cities').then(r => setCities(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    sessionStorage.setItem('adminReservationsFilters', JSON.stringify({ draft, applied, page, statusFilter }));
  }, [draft, applied, page, statusFilter]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = { page, limit: 15 };
        if (statusFilter)        params.status       = statusFilter;
        if (applied.guestSearch) params.guestSearch  = applied.guestSearch;
        if (applied.hotelSearch) params.hotelSearch  = applied.hotelSearch;
        if (applied.cityId)      params.cityId       = applied.cityId;
        if (applied.roomType)    params.roomType     = applied.roomType;
        if (applied.checkInFrom) params.checkInFrom  = applied.checkInFrom;
        if (applied.checkInTo)   params.checkInTo    = applied.checkInTo;
        if (applied.minPrice)    params.minPrice     = applied.minPrice;
        if (applied.maxPrice)    params.maxPrice     = applied.maxPrice;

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
  }, [page, statusFilter, applied]);

  async function handleCancel(id: number, code: string) {
    if (!window.confirm(`Czy na pewno chcesz anulować rezerwację ${code}?\nŚrodki zostaną zwrócone na konto gościa.`)) return;
    setCancelling(id);
    try {
      await api.patch(`/admin/reservations/${id}/cancel`);
      const params: Record<string, string | number> = { page, limit: 15 };
      if (statusFilter)        params.status       = statusFilter;
      if (applied.guestSearch) params.guestSearch  = applied.guestSearch;
      if (applied.hotelSearch) params.hotelSearch  = applied.hotelSearch;
      if (applied.cityId)      params.cityId       = applied.cityId;
      if (applied.roomType)    params.roomType     = applied.roomType;
      if (applied.checkInFrom) params.checkInFrom  = applied.checkInFrom;
      if (applied.checkInTo)   params.checkInTo    = applied.checkInTo;
      if (applied.minPrice)    params.minPrice     = applied.minPrice;
      if (applied.maxPrice)    params.maxPrice     = applied.maxPrice;
      const response = await api.get('/admin/reservations', { params });
      setReservations(response.data.reservations);
      setTotalPages(response.data.pagination.totalPages);
    } catch {
      alert('Nie udało się anulować rezerwacji.');
    } finally {
      setCancelling(null);
    }
  }

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const params: Record<string, string | number> = { page: 1, limit: 9999 };
      if (statusFilter)        params.status       = statusFilter;
      if (applied.guestSearch) params.guestSearch  = applied.guestSearch;
      if (applied.hotelSearch) params.hotelSearch  = applied.hotelSearch;
      if (applied.cityId)      params.cityId       = applied.cityId;
      if (applied.roomType)    params.roomType     = applied.roomType;
      if (applied.checkInFrom) params.checkInFrom  = applied.checkInFrom;
      if (applied.checkInTo)   params.checkInTo    = applied.checkInTo;
      if (applied.minPrice)    params.minPrice     = applied.minPrice;
      if (applied.maxPrice)    params.maxPrice     = applied.maxPrice;
      const res = await api.get<{ reservations: AdminReservation[] }>('/admin/reservations', { params });
      const date = new Date().toISOString().split('T')[0];
      exportAdminReservationsExcel(res.data.reservations, `rezerwacje-${date}`);
    } catch {
      alert('Błąd eksportu danych.');
    } finally {
      setExporting(false);
    }
  };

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

      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-gray-800">Wszystkie rezerwacje</h1>
        <button
          onClick={handleExportExcel}
          disabled={exporting}
          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition disabled:opacity-50"
        >
          {exporting ? 'Eksportowanie…' : '📥 Eksportuj Excel'}
        </button>
      </div>

      {/* Panel filtrów */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Gość (imię lub nazwisko)</label>
            <input
              type="text"
              value={draft.guestSearch}
              onChange={e => setDraft(d => ({ ...d, guestSearch: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && applyFilters()}
              placeholder="np. Kowalski"
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Nazwa hotelu</label>
            <input
              type="text"
              value={draft.hotelSearch}
              onChange={e => setDraft(d => ({ ...d, hotelSearch: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && applyFilters()}
              placeholder="np. Hotel Praga"
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Miasto</label>
            <select
              value={draft.cityId}
              onChange={e => setDraft(d => ({ ...d, cityId: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              <option value="">Wszystkie miasta</option>
              {cities.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Typ pokoju</label>
            <select
              value={draft.roomType}
              onChange={e => setDraft(d => ({ ...d, roomType: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            >
              <option value="">Wszystkie typy</option>
              <option value="SINGLE">Jednoosobowy</option>
              <option value="DOUBLE">Dwuosobowy</option>
              <option value="TRIPLE">Trzyosobowy</option>
              <option value="APARTMENT">Czteroosobowy</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Cena min (PLN)</label>
            <input
              type="number"
              value={draft.minPrice}
              onChange={e => setDraft(d => ({ ...d, minPrice: e.target.value }))}
              min="0"
              placeholder="0"
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Cena max (PLN)</label>
            <input
              type="number"
              value={draft.maxPrice}
              onChange={e => setDraft(d => ({ ...d, maxPrice: e.target.value }))}
              min="0"
              placeholder="∞"
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Check-in od</label>
            <PolishDatePicker
              value={draft.checkInFrom}
              onChange={val => setDraft(d => ({ ...d, checkInFrom: val }))}
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Check-in do</label>
            <PolishDatePicker
              value={draft.checkInTo}
              onChange={val => setDraft(d => ({ ...d, checkInTo: val }))}
              min={draft.checkInFrom || undefined}
              className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={applyFilters}
            className="bg-blue-600 text-white px-5 py-1.5 rounded text-sm hover:bg-blue-700 transition"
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
                  <th className="px-4 py-3 font-medium text-gray-600">Akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reservations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-gray-400">
                      Brak rezerwacji spełniających kryteria wyszukiwania
                    </td>
                  </tr>
                ) : reservations.map((r) => (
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
                      {ROOM_TYPE_PL[r.room.type] ?? r.room.type} #{r.room.roomNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {new Date(r.checkIn).toLocaleDateString('pl-PL')} — {new Date(r.checkOut).toLocaleDateString('pl-PL')}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {Number(r.totalPrice).toFixed(2)} PLN
                    </td>
                    <td className="px-4 py-3">{statusBadge(r.status)}</td>
                    <td className="px-4 py-3">
                      {r.status === 'CONFIRMED' && (
                        <button
                          onClick={() => handleCancel(r.id, r.reservationCode)}
                          disabled={cancelling === r.id}
                          className="bg-red-600 text-white px-3 py-1 rounded text-xs hover:bg-red-700 transition disabled:opacity-50"
                        >
                          {cancelling === r.id ? 'Anulowanie…' : 'Anuluj'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
