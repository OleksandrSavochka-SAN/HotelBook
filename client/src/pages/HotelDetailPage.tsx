// Strona szczegółów hotelu — galeria z lightboxem, opis, picker dat, grupy pokoi i kalendarz dostępności.
import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StarRating from '../components/StarRating';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import PolishDatePicker from '../components/PolishDatePicker';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { HotelDetail, RoomGroup } from '../types/hotel';

const amenityIcons: Record<string, string> = {
  wifi: '📶', car: '🅿️', waves: '🏊', utensils: '🍽️',
  dumbbell: '💪', snowflake: '❄️', sparkles: '✨', bell: '🛎️',
};

const roomTypeLabels: Record<string, string> = {
  SINGLE: 'Pokój jednoosobowy',
  DOUBLE: 'Pokój dwuosobowy',
  TRIPLE: 'Pokój trzyosobowy',
  APARTMENT: 'Pokój czteroosobowy',
};

const formatDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
};

export default function HotelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const initialCheckIn = searchParams.get('checkIn') || '';
  const initialCheckOut = searchParams.get('checkOut') || '';
  const initialGuests = searchParams.get('guests') || '';

  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [roomGroups, setRoomGroups] = useState<RoomGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Daty — mogą być ustawione z URL lub wybrane na stronie
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(initialGuests);
  const [showDatePicker, setShowDatePicker] = useState(!initialCheckIn || !initialCheckOut);

  const _d = new Date();
  const today = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, '0')}-${String(_d.getDate()).padStart(2, '0')}`;

  const fetchRooms = async (ciDate: string, coDate: string) => {
    const roomParams: Record<string, string> = {};
    if (ciDate) roomParams.checkIn = ciDate;
    if (coDate) roomParams.checkOut = coDate;
    const roomsRes = await api.get<RoomGroup[]>(`/hotels/${id}/rooms`, { params: roomParams });
    setRoomGroups(roomsRes.data);
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const hotelRes = await api.get<HotelDetail>(`/hotels/${id}`);
        setHotel(hotelRes.data);
        await fetchRooms(initialCheckIn, initialCheckOut);
      } catch (err) {
        console.error('Błąd pobierania hotelu:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Obsługa klawiatury w lightboxie
  useEffect(() => {
    if (!lightboxOpen || !hotel) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setSelectedPhoto((prev) => (prev + 1) % hotel.photos.length);
      if (e.key === 'ArrowLeft') setSelectedPhoto((prev) => (prev - 1 + hotel.photos.length) % hotel.photos.length);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, hotel]);

  const handleSearchAvailability = async () => {
    if (!checkIn || !checkOut) return;
    try {
      await fetchRooms(checkIn, checkOut);
      setShowDatePicker(false);
    } catch (err) {
      console.error('Błąd pobierania dostępności:', err);
    }
  };

  const handleBook = (group: RoomGroup) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const params = new URLSearchParams();
    params.set('hotelId', id!);
    params.set('roomType', group.type);
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests) params.set('guests', guests);
    navigate(`/booking?${params.toString()}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">Ładowanie...</div>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-500">Hotel nie znaleziony</div>
      </div>
    );
  }

  const datesConfirmed = !!(checkIn && checkOut && !showDatePicker);
  const guestsNum = guests ? parseInt(guests) || 0 : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-6">
        <button
          onClick={() => navigate(-1)}
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          &larr; Wróć do wyników
        </button>

        {/* Nagłówek */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold text-gray-800">{hotel.name}</h1>
            <StarRating stars={hotel.stars} size="lg" />
          </div>
          <p className="text-gray-500">{hotel.city.name} &bull; {hotel.address}</p>
        </div>

        {/* Galeria */}
        <div className="mb-8">
          {hotel.photos.length > 0 ? (
            <>
              <div
                className="rounded-xl overflow-hidden relative group"
                style={{ aspectRatio: '21/9' }}
              >
                <img
                  src={hotel.photos[selectedPhoto].url}
                  alt={hotel.photos[selectedPhoto].altText || hotel.name}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setLightboxOpen(true)}
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                {hotel.photos.length > 1 && (
                  <>
                    <button
                      onClick={() => setSelectedPhoto((prev) => (prev - 1 + hotel.photos.length) % hotel.photos.length)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white w-10 h-10 rounded-full flex items-center justify-center text-xl opacity-0 group-hover:opacity-100 transition-opacity"
                    >‹</button>
                    <button
                      onClick={() => setSelectedPhoto((prev) => (prev + 1) % hotel.photos.length)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white w-10 h-10 rounded-full flex items-center justify-center text-xl opacity-0 group-hover:opacity-100 transition-opacity"
                    >›</button>
                  </>
                )}
              </div>
              {hotel.photos.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto">
                  {hotel.photos.map((photo, i) => (
                    <button
                      key={photo.id}
                      onClick={() => setSelectedPhoto(i)}
                      className={`w-24 h-16 rounded-lg overflow-hidden shrink-0 transition ${i === selectedPhoto ? 'ring-2 ring-blue-500' : 'opacity-70 hover:opacity-100'}`}
                    >
                      <img src={photo.url} alt={photo.altText || `Zdjęcie ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="bg-linear-to-br from-blue-100 to-blue-200 rounded-xl h-80 flex items-center justify-center">
              <div className="text-center">
                <span className="text-6xl block mb-2">🏨</span>
                <p className="text-gray-600">Brak zdjęć</p>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lewa kolumna: opis + pokoje */}
          <div className="lg:col-span-2 space-y-6">
            {/* Opis + udogodnienia */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-3">O hotelu</h2>
              <p className="text-gray-600 mb-4">{hotel.description}</p>
              <h3 className="font-medium text-gray-800 mb-2">Udogodnienia</h3>
              <div className="flex flex-wrap gap-2">
                {hotel.amenities.map((amenity) => (
                  <span key={amenity.id} className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-sm">
                    {amenityIcons[amenity.icon || ''] || '•'} {amenity.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Sekcja dostępności pokoi */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              {/* Nagłówek z datami */}
              {datesConfirmed ? (
                <div className="mb-5">
                  <h2 className="text-xl font-semibold text-gray-800 mb-1">
                    Dostępne pokoje w wybranym terminie
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                    <span>
                      Check-in: <strong>{formatDate(checkIn)}</strong>
                    </span>
                    <span>&bull;</span>
                    <span>
                      Check-out: <strong>{formatDate(checkOut)}</strong>
                    </span>
                    {guests && (
                      <>
                        <span>&bull;</span>
                        <span>Goście: <strong>{guests}</strong></span>
                      </>
                    )}
                    <button
                      onClick={() => setShowDatePicker(true)}
                      className="text-blue-600 hover:underline text-xs ml-1"
                    >
                      Zmień daty
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mb-5">
                  <h2 className="text-xl font-semibold text-gray-800 mb-3">Sprawdź dostępność pokoi</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Check-in</label>
                      <PolishDatePicker
                        value={checkIn}
                        onChange={(v) => { setCheckIn(v); if (checkOut && v >= checkOut) setCheckOut(''); }}
                        min={today}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Check-out</label>
                      <PolishDatePicker
                        value={checkOut}
                        onChange={setCheckOut}
                        min={checkIn || today}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Goście</label>
                      <input
                        type="number"
                        value={guests}
                        onChange={(e) => setGuests(e.target.value)}
                        min={1}
                        max={4}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="1"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleSearchAvailability}
                    disabled={!checkIn || !checkOut}
                    className="mt-3 bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    Sprawdź dostępność
                  </button>
                </div>
              )}

              {/* Lista grup pokoi */}
              {roomGroups.length === 0 ? (
                <p className="text-gray-400 text-sm">Brak pokoi w tym hotelu.</p>
              ) : (
                <div className="space-y-4">
                  {roomGroups.map((group) => {
                    const capacityOk = guestsNum === 0 || group.capacity >= guestsNum;
                    return (
                      <div
                        key={group.type}
                        className={`border rounded-xl p-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 transition ${
                          !capacityOk
                            ? 'border-red-200 bg-red-50 opacity-80'
                            : !group.hasAvailable && datesConfirmed
                            ? 'border-red-200 bg-red-50 opacity-70'
                            : 'border-gray-200 hover:border-blue-300 hover:shadow-sm'
                        }`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-semibold text-gray-800 text-lg">
                              {roomTypeLabels[group.type] || group.type}
                            </h3>
                            {datesConfirmed ? (
                              <span className={`text-sm font-medium px-2.5 py-0.5 rounded-full ${
                                group.availableCount === 0
                                  ? 'bg-red-100 text-red-700'
                                  : group.availableCount < group.totalCount
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-green-100 text-green-700'
                              }`}>
                                {group.availableCount} z {group.totalCount} dostępnych
                              </span>
                            ) : (
                              <span className="text-sm text-gray-500 px-2.5 py-0.5 rounded-full bg-gray-100">
                                {group.totalCount} {group.totalCount === 1 ? 'pokój' : 'pokoi'}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{group.description}</p>
                          <p className="text-xs text-gray-400">
                            Pojemność: {group.capacity} {group.capacity === 1 ? 'osoba' : 'osoby'} &bull; Maks. pobyt: {group.maxStay} nocy
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-2xl font-bold text-blue-600">
                            {group.pricePerNight.toFixed(0)} PLN
                          </div>
                          <div className="text-xs text-gray-400 mb-3">za noc</div>

                          {!capacityOk ? (
                            <div>
                              <p className="text-sm text-red-600 font-medium">Za mała pojemność</p>
                              <p className="text-xs text-red-400 mt-0.5">
                                Max. {group.capacity} {group.capacity === 1 ? 'osoba' : 'osoby'}
                              </p>
                            </div>
                          ) : !group.hasAvailable && datesConfirmed ? (
                            <span className="text-sm text-red-600 font-medium">Brak dostępnych pokoi</span>
                          ) : (
                            <button
                              onClick={() => handleBook(group)}
                              className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                            >
                              Zarezerwuj
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Prawa kolumna: kalendarz */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow-sm p-4">
              <h2 className="font-semibold text-gray-800 mb-3">Kalendarz dostępności</h2>
              <AvailabilityCalendar roomGroups={roomGroups} />
            </div>
          </div>
        </div>

        {/* Lightbox */}
        {lightboxOpen && hotel.photos.length > 0 && (
          <div
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 text-white/80 hover:text-white text-4xl z-10 w-12 h-12 flex items-center justify-center"
            >✕</button>
            <div className="absolute top-4 left-4 text-white/70 text-sm">
              {selectedPhoto + 1} / {hotel.photos.length}
            </div>
            {hotel.photos.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); setSelectedPhoto((prev) => (prev - 1 + hotel.photos.length) % hotel.photos.length); }}
                className="absolute left-4 text-white/70 hover:text-white text-5xl z-10"
              >‹</button>
            )}
            <img
              src={hotel.photos[selectedPhoto].url}
              alt={hotel.photos[selectedPhoto].altText || hotel.name}
              className="max-w-[90vw] max-h-[85vh] object-contain select-none"
              onClick={(e) => e.stopPropagation()}
            />
            {hotel.photos.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); setSelectedPhoto((prev) => (prev + 1) % hotel.photos.length); }}
                className="absolute right-4 text-white/70 hover:text-white text-5xl z-10"
              >›</button>
            )}
            {hotel.photos.length > 1 && (
              <div className="absolute bottom-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
                {hotel.photos.map((photo, i) => (
                  <button
                    key={photo.id}
                    onClick={() => setSelectedPhoto(i)}
                    className={`w-16 h-12 rounded overflow-hidden transition ${i === selectedPhoto ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-80'}`}
                  >
                    <img src={photo.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
