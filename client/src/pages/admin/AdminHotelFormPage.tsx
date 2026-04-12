import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import AdminLayout from '../../components/AdminLayout';
import type { City } from '../../types/hotel';

interface AmenityItem {
  id: number;
  name: string;
  icon: string | null;
}

interface RoomItem {
  id: number;
  type: string;
  roomNumber: string;
  pricePerNight: number;
  capacity: number;
  maxStay: number;
  description: string;
}

export default function AdminHotelFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [cities, setCities] = useState<City[]>([]);
  const [amenities, setAmenities] = useState<AmenityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    address: '',
    stars: 3,
    cityId: 0,
    amenityIds: [] as number[],
  });

  // === Pokoje (tryb edycji) ===
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [roomForm, setRoomForm] = useState({
    type: 'SINGLE',
    description: '',
    pricePerNight: 200,
    capacity: 1,
    maxStay: 14,
    roomNumber: '',
  });

  // Pobierz miasta i udogodnienia
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [citiesRes, amenitiesRes] = await Promise.all([
          api.get<City[]>('/cities'),
          api.get<AmenityItem[]>('/admin/amenities'),
        ]);
        setCities(citiesRes.data);
        setAmenities(amenitiesRes.data);
      } catch {
        console.error('Błąd pobierania danych');
      }
    };
    fetchData();
  }, []);

  // Jeśli edycja — pobierz dane hotelu
  useEffect(() => {
    if (!id) return;

    const fetchHotel = async () => {
      try {
        const response = await api.get(`/admin/hotels/${id}`);
        const hotel = response.data;
        setForm({
          name: hotel.name,
          description: hotel.description,
          address: hotel.address,
          stars: hotel.stars,
          cityId: hotel.cityId || hotel.city?.id || 0,
          amenityIds: hotel.amenities?.map(
            (ha: { amenity: AmenityItem }) => ha.amenity.id
          ) || [],
        });
      } catch {
        setError('Nie znaleziono hotelu');
      }
    };
    fetchHotel();
  }, [id]);

  // Pobierz pokoje hotelu (tryb edycji)
  useEffect(() => {
    if (!id) return;
    const fetchRooms = async () => {
      try {
        const response = await api.get(`/hotels/${id}/rooms`);
        setRooms(response.data);
      } catch {
        console.error('Błąd pobierania pokoi');
      }
    };
    fetchRooms();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isEditing) {
        await api.put(`/admin/hotels/${id}`, form);
      } else {
        await api.post('/admin/hotels', form);
      }
      navigate('/admin/hotels');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Błąd zapisu hotelu');
    } finally {
      setLoading(false);
    }
  };

  const toggleAmenity = (amenityId: number) => {
    setForm((prev) => ({
      ...prev,
      amenityIds: prev.amenityIds.includes(amenityId)
        ? prev.amenityIds.filter((a) => a !== amenityId)
        : [...prev.amenityIds, amenityId],
    }));
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/admin/hotels/${id}/rooms`, {
        ...roomForm,
        pricePerNight: Number(roomForm.pricePerNight),
        capacity: Number(roomForm.capacity),
        maxStay: Number(roomForm.maxStay),
      });
      const response = await api.get(`/hotels/${id}/rooms`);
      setRooms(response.data);
      setShowRoomForm(false);
      setRoomForm({ type: 'SINGLE', description: '', pricePerNight: 200, capacity: 1, maxStay: 14, roomNumber: '' });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Błąd dodawania pokoju');
    }
  };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">
        {isEditing ? 'Edytuj hotel' : 'Dodaj nowy hotel'}
      </h1>

      {error && <p className="text-red-500 mb-4 bg-red-50 p-3 rounded">{error}</p>}

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6 max-w-2xl">
        {/* Nazwa */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Nazwa hotelu</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            required
          />
        </div>

        {/* Opis */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Opis</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            rows={3}
            required
          />
        </div>

        {/* Adres */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Adres</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            required
          />
        </div>

        {/* Miasto + Gwiazdki */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Miasto</label>
            <select
              value={form.cityId}
              onChange={(e) => setForm({ ...form, cityId: Number(e.target.value) })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              required
            >
              <option value={0}>Wybierz miasto</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gwiazdki</label>
            <select
              value={form.stars}
              onChange={(e) => setForm({ ...form, stars: Number(e.target.value) })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              {[1, 2, 3, 4, 5].map((s) => (
                <option key={s} value={s}>
                  {'★'.repeat(s)} ({s})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Udogodnienia */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Udogodnienia</label>
          <div className="flex flex-wrap gap-2">
            {amenities.map((amenity) => (
              <label
                key={amenity.id}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm cursor-pointer transition ${
                  form.amenityIds.includes(amenity.id)
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.amenityIds.includes(amenity.id)}
                  onChange={() => toggleAmenity(amenity.id)}
                  className="hidden"
                />
                {amenity.icon} {amenity.name}
              </label>
            ))}
          </div>
        </div>

        {/* Przyciski */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? 'Zapisywanie...' : isEditing ? 'Zapisz zmiany' : 'Dodaj hotel'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/hotels')}
            className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg text-sm font-medium hover:bg-gray-300 transition"
          >
            Anuluj
          </button>
        </div>
      </form>

      {/* Sekcja pokoi — tylko w trybie edycji */}
      {isEditing && (
        <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mt-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Pokoje ({rooms.length})</h2>
            <button
              onClick={() => setShowRoomForm(!showRoomForm)}
              className="text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition"
            >
              {showRoomForm ? 'Anuluj' : '+ Dodaj pokój'}
            </button>
          </div>

          {showRoomForm && (
            <form onSubmit={handleAddRoom} className="bg-gray-50 p-4 rounded-lg mb-4">
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Typ</label>
                  <select
                    value={roomForm.type}
                    onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                  >
                    <option value="SINGLE">Jednoosobowy</option>
                    <option value="DOUBLE">Dwuosobowy</option>
                    <option value="APARTMENT">Apartament</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Nr pokoju</label>
                  <input
                    type="text"
                    value={roomForm.roomNumber}
                    onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Cena/noc (PLN)</label>
                  <input
                    type="number"
                    value={roomForm.pricePerNight}
                    onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: Number(e.target.value) })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    min="1"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Pojemność</label>
                  <input
                    type="number"
                    value={roomForm.capacity}
                    onChange={(e) => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    min="1"
                    required
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="block text-xs font-medium text-gray-600 mb-1">Opis</label>
                <input
                  type="text"
                  value={roomForm.description}
                  onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
                  className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                className="bg-green-600 text-white px-4 py-1.5 rounded text-sm hover:bg-green-700 transition"
              >
                Dodaj pokój
              </button>
            </form>
          )}

          <div className="space-y-2">
            {rooms.map((room) => (
              <div key={room.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg text-sm">
                <div>
                  <span className="font-medium text-gray-800">
                    {room.type === 'SINGLE' ? 'Jednoosobowy' : room.type === 'DOUBLE' ? 'Dwuosobowy' : 'Apartament'}
                  </span>
                  <span className="text-gray-500 ml-2">#{room.roomNumber}</span>
                  <span className="text-gray-400 ml-2">— {room.description}</span>
                </div>
                <div className="text-right">
                  <span className="font-medium text-gray-800">{room.pricePerNight} PLN/noc</span>
                  <span className="text-gray-400 ml-2">({room.capacity} os.)</span>
                </div>
              </div>
            ))}
            {rooms.length === 0 && <p className="text-gray-400 text-sm">Brak pokoi</p>}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}