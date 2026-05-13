// Strona główna — wyszukiwarka hoteli, kafelki miast i sekcja rekomendacji Clojure.
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StarRating from '../components/StarRating';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import PolishDatePicker from '../components/PolishDatePicker';
import type { City } from '../types/hotel';

interface RecommendedHotel {
  id: number;
  name: string;
  description: string;
  address: string;
  stars: number;
  city: { id: number; name: string };
  amenities: { id: number; name: string; icon: string }[];
  photo: { url: string; altText: string } | null;
  minPricePerNight: number | null;
  score: number;
}

const amenityIcons: Record<string, string> = {
  dumbbell: '💪', waves: '🏊', utensils: '🍽️', car: '🅿️',
  wifi: '📶', 'room-service': '🛎️', snowflake: '❄️', sparkles: '✨',
};

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('1');

  // Rekomendacje
  const [recommendations, setRecommendations] = useState<RecommendedHotel[]>([]);
  const [personalized, setPersonalized] = useState(false);
  const [hasHistory, setHasHistory] = useState(false);
  const [loadingRec, setLoadingRec] = useState(true);

  useEffect(() => {
    api.get<City[]>('/cities').then((res) => setCities(res.data)).catch(console.error);
  }, []);

  // Pobierz rekomendacje ponownie, gdy zmieni się status logowania
  useEffect(() => {
    api
      .get<{ recommendations: RecommendedHotel[]; personalized: boolean; hasHistory: boolean }>(
        '/recommendations?limit=6'
      )
      .then((res) => {
        setRecommendations(res.data.recommendations || []);
        setPersonalized(res.data.personalized || false);
        setHasHistory(res.data.hasHistory || false);
      })
      .catch(() => {
        setRecommendations([]);
        setPersonalized(false);
      })
      .finally(() => setLoadingRec(false));
  }, [user]);

  const _d = new Date();
  const today = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, '0')}-${String(_d.getDate()).padStart(2, '0')}`;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (cityId) params.set('cityId', cityId);
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests) params.set('guests', guests);
    navigate(`/hotels?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            Znajdź idealny hotel w Polsce
          </h1>
          <p className="text-xl text-gray-500">
            Warszawa &bull; Kraków &bull; Gdańsk &bull; Wrocław &bull; Poznań
          </p>
        </div>

        {/* Formularz wyszukiwania */}
        <form
          onSubmit={handleSearch}
          className="bg-white rounded-xl shadow-lg p-6 max-w-4xl mx-auto"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Miasto</label>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Wszystkie miasta</option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data przyjazdu</label>
              <PolishDatePicker
                value={checkIn}
                onChange={(v) => { setCheckIn(v); if (checkOut && v >= checkOut) setCheckOut(''); }}
                min={today}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Data wyjazdu</label>
              <PolishDatePicker
                value={checkOut}
                onChange={setCheckOut}
                min={checkIn || today}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Liczba gości</label>
              <select
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'gość' : 'gości'}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold text-lg hover:bg-blue-700 transition"
          >
            Szukaj hoteli
          </button>
        </form>

        {/* Sekcja miast */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-5 gap-4 max-w-4xl mx-auto">
          {cities.map((city) => (
            <button
              key={city.id}
              onClick={() => navigate(`/hotels?cityId=${city.id}`)}
              className="bg-white rounded-lg shadow-sm p-6 text-center hover:shadow-md hover:bg-blue-50 transition group"
            >
              <div className="text-3xl mb-2">🏨</div>
              <h3 className="font-semibold text-gray-800 group-hover:text-blue-600 transition">
                {city.name}
              </h3>
            </button>
          ))}
        </div>

        {/* ===== SEKCJA REKOMENDACJI ===== */}
        <section className="mt-20">
          <h2 className="text-3xl font-bold text-gray-800 mb-2">
            {!personalized
              ? '🏆 Popularne hotele'
              : hasHistory
                ? '⭐ Polecane hotele dla Ciebie'
                : '🌟 Popularne wśród naszych gości'}
          </h2>
          <p className="text-gray-500 mb-8">
            {!personalized
              ? 'Nasz wybór hoteli wartych uwagi'
              : hasHistory
                ? 'Rekomendacje dopasowane do Twoich preferencji'
                : 'Im więcej rezerwujesz, tym lepiej dopasujemy propozycje do Ciebie'}
          </p>

          {loadingRec && <p className="text-gray-400">Ładowanie rekomendacji...</p>}

          {!loadingRec && recommendations.length === 0 && (
            <p className="text-gray-400">Brak rekomendacji.</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((hotel) => (
              <Link
                key={hotel.id}
                to={`/hotels/${hotel.id}`}
                className="bg-white rounded-xl shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col"
              >
                {/* Zdjęcie placeholder */} 
               <div className="relative h-40 bg-gray-100 overflow-hidden">
                  {hotel.photo ? (
                    <img
                      src={hotel.photo.url}
                      alt={hotel.photo.altText || hotel.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-blue-100 to-blue-200">
                      <span className="text-4xl">🏨</span>
                    </div>
                  )}

                </div>

                {/* Treść karty */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-semibold text-gray-800 truncate">
                      {hotel.name}
                    </h3>
                    <StarRating stars={hotel.stars} size="sm" />
                  </div>

                  <p className="text-sm text-gray-500 mb-2">
                    {hotel.city.name} &bull; {hotel.address}
                  </p>

                  <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                    {hotel.description}
                  </p>

                  {/* Udogodnienia */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {hotel.amenities.slice(0, 4).map((a) => (
                      <span
                        key={a.id}
                        className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded"
                      >
                        {amenityIcons[a.icon || ''] || '•'} {a.name}
                      </span>
                    ))}
                    {hotel.amenities.length > 4 && (
                      <span className="text-xs bg-gray-100 text-gray-400 px-2 py-1 rounded">
                        +{hotel.amenities.length - 4}
                      </span>
                    )}
                  </div>

                  {/* Cena */}
                  <div className="text-right mt-auto">
                    {hotel.minPricePerNight !== null ? (
                      <span className="text-lg font-bold text-blue-600">
                        od {hotel.minPricePerNight.toFixed(0)} PLN
                        <span className="text-sm font-normal text-gray-400"> / noc</span>
                      </span>
                    ) : (
                      <span className="text-sm text-gray-400">Brak pokoi</span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}