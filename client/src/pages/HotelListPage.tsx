// Lista hoteli z filtrami bocznymi (gwiazdki, cena, udogodnienia), sortowaniem i paginacją.
import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import HotelCard from '../components/HotelCard';
import api from '../services/api';
import type { HotelListItem, Amenity, PaginationInfo } from '../types/hotel';

export default function HotelListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Dane
  const [hotels, setHotels] = useState<HotelListItem[]>([]);
  const [allAmenities, setAllAmenities] = useState<Amenity[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // Filtry z URL
  const cityId = searchParams.get('cityId') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const guests = searchParams.get('guests') || '';
  const stars = searchParams.get('stars') || '';
  const amenities = searchParams.get('amenities') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sortBy = searchParams.get('sortBy') || '';
  const page = searchParams.get('page') || '1';

  // Stan filtrów lokalnych (do formularza bocznego)
  const [localStars, setLocalStars] = useState<number[]>(
    stars ? stars.split(',').map(Number) : []
  );
  const [localAmenities, setLocalAmenities] = useState<number[]>(
    amenities ? amenities.split(',').map(Number) : []
  );
  const [localMinPrice, setLocalMinPrice] = useState(minPrice);
  const [localMaxPrice, setLocalMaxPrice] = useState(maxPrice);

  // Pobierz listę udogodnień z API (faktyczne ID z bazy)
  useEffect(() => {
    api.get<Amenity[]>('/amenities').then((res) => setAllAmenities(res.data));
  }, []);

  // Pobierz hotele
  const fetchHotels = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (cityId) params.cityId = cityId;
      if (checkIn) params.checkIn = checkIn;
      if (checkOut) params.checkOut = checkOut;
      if (guests) params.guests = guests;
      if (stars) params.stars = stars;
      if (amenities) params.amenities = amenities;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (sortBy) params.sortBy = sortBy;
      params.page = page;
      params.limit = '10';

      const res = await api.get<{ hotels: HotelListItem[]; pagination: PaginationInfo }>(
        '/hotels',
        { params }
      );
      setHotels(res.data.hotels);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('Błąd pobierania hoteli:', err);
    } finally {
      setLoading(false);
    }
  }, [cityId, checkIn, checkOut, guests, stars, amenities, minPrice, maxPrice, sortBy, page]);

  useEffect(() => {
    fetchHotels();
  }, [fetchHotels]);

  // Zastosuj filtry boczne
  const applyFilters = () => {
    const newParams = new URLSearchParams(searchParams);

    if (localStars.length > 0) {
      newParams.set('stars', localStars.sort().join(','));
    } else {
      newParams.delete('stars');
    }

    if (localAmenities.length > 0) {
      newParams.set('amenities', localAmenities.sort().join(','));
    } else {
      newParams.delete('amenities');
    }

    if (localMinPrice) {
      newParams.set('minPrice', localMinPrice);
    } else {
      newParams.delete('minPrice');
    }

    if (localMaxPrice) {
      newParams.set('maxPrice', localMaxPrice);
    } else {
      newParams.delete('maxPrice');
    }

    newParams.set('page', '1'); // reset paginacji
    setSearchParams(newParams);
  };

  // Wyczyść filtry boczne
  const clearFilters = () => {
    setLocalStars([]);
    setLocalAmenities([]);
    setLocalMinPrice('');
    setLocalMaxPrice('');

    const newParams = new URLSearchParams(searchParams);
    newParams.delete('stars');
    newParams.delete('amenities');
    newParams.delete('minPrice');
    newParams.delete('maxPrice');
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const hasActiveFilters =
    localStars.length > 0 ||
    localAmenities.length > 0 ||
    localMinPrice !== '' ||
    localMaxPrice !== '';

  // Zmiana sortowania
  const handleSortChange = (newSort: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (newSort) {
      newParams.set('sortBy', newSort);
    } else {
      newParams.delete('sortBy');
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  // Paginacja
  const goToPage = (newPage: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', String(newPage));
    setSearchParams(newParams);
  };

  // Toggle gwiazdki
  const toggleStar = (star: number) => {
    setLocalStars((prev) =>
      prev.includes(star) ? prev.filter((s) => s !== star) : [...prev, star]
    );
  };

  // Toggle udogodnienie
  const toggleAmenity = (id: number) => {
    setLocalAmenities((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-6">
        <button
          onClick={() => navigate('/')}
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          &larr; Strona główna
        </button>

        <div className="flex gap-6">
          {/* Panel filtrów (lewy) */}
          <aside className="w-64 shrink-0 hidden lg:block">
            <div className="bg-white rounded-lg shadow-sm p-4 sticky top-20">
              <h2 className="font-semibold text-gray-800 mb-4">Filtry</h2>

              {/* Gwiazdki */}
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Kategoria</h3>
                {[5, 4, 3, 2, 1].map((star) => (
                  <label key={star} className="flex items-center gap-2 mb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localStars.includes(star)}
                      onChange={() => toggleStar(star)}
                      className="rounded"
                    />
                    <span className="text-yellow-500 text-sm">{'★'.repeat(star)}{'☆'.repeat(5 - star)}</span>
                  </label>
                ))}
              </div>

              {/* Cena */}
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Cena za noc (PLN)</h3>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="od"
                    value={localMinPrice}
                    onChange={(e) => setLocalMinPrice(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    min="0"
                  />
                  <input
                    type="number"
                    placeholder="do"
                    value={localMaxPrice}
                    onChange={(e) => setLocalMaxPrice(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    min="0"
                  />
                </div>
              </div>

              {/* Udogodnienia */}
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Udogodnienia</h3>
                {allAmenities.map((amenity) => (
                  <label key={amenity.id} className="flex items-center gap-2 mb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localAmenities.includes(amenity.id)}
                      onChange={() => toggleAmenity(amenity.id)}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-600">{amenity.name}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={applyFilters}
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                >
                  Zastosuj filtry
                </button>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg text-sm font-medium hover:bg-gray-300 transition"
                  >
                    Wyczyść
                  </button>
                )}
              </div>
            </div>
          </aside>

          {/* Wyniki (prawy) */}
          <div className="flex-1">
            {/* Nagłówek z sortowaniem */}
            <div className="flex justify-between items-center mb-4">
              <h1 className="text-xl font-semibold text-gray-800">
                {loading ? 'Szukam...' : `Znaleziono ${pagination?.total || 0} hoteli`}
              </h1>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Domyślne</option>
                <option value="price_asc">Cena: rosnąco</option>
                <option value="price_desc">Cena: malejąco</option>
                <option value="stars_desc">Gwiazdki: malejąco</option>
              </select>
            </div>

            {/* Lista hoteli */}
            {loading ? (
              <div className="text-center py-12 text-gray-500">Ładowanie...</div>
            ) : hotels.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm">
                <p className="text-gray-500 text-lg">Brak hoteli spełniających kryteria</p>
                <p className="text-gray-400 text-sm mt-2">Spróbuj zmienić filtry wyszukiwania</p>
              </div>
            ) : (
              <div className="space-y-4">
                {hotels.map((hotel) => (
                  <HotelCard
                    key={hotel.id}
                    hotel={hotel}
                    checkIn={checkIn}
                    checkOut={checkOut}
                    guests={guests}
                  />
                ))}
              </div>
            )}

            {/* Paginacja */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => goToPage(p)}
                    className={`px-3 py-1.5 rounded text-sm ${
                      p === pagination.page
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}