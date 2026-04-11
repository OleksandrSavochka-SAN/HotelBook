import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import type { City } from '../types/hotel';

export default function HomePage() {
  const navigate = useNavigate();
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');

  useEffect(() => {
    api.get<City[]>('/cities').then((res) => setCities(res.data)).catch(console.error);
  }, []);

  // Minimalna data check-in to dzisiaj
  const today = new Date().toISOString().split('T')[0];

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
            {/* Miasto */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Miasto
              </label>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Wszystkie miasta</option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Check-in */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data przyjazdu
              </label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  // Jeśli check-out jest wcześniej niż check-in, wyczyść go
                  if (checkOut && e.target.value >= checkOut) {
                    setCheckOut('');
                  }
                }}
                min={today}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Check-out */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data wyjazdu
              </label>
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                min={checkIn || today}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Goście */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Liczba gości
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'gość' : n < 5 ? 'gości' : 'gości'}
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
      </main>
    </div>
  );
}