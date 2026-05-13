// Formularz dodawania i edycji hotelu — dane podstawowe, udogodnienia, pokoje i zdjęcia.
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import AdminLayout from '../../components/AdminLayout';
import type { City } from '../../types/hotel';

const ROOM_CAPACITY_MAX: Record<string, number> = {
  SINGLE: 1,
  DOUBLE: 2,
  TRIPLE: 3,
  APARTMENT: 4,
};

const roomTypeLabel: Record<string, string> = {
  SINGLE: 'Jednoosobowy',
  DOUBLE: 'Dwuosobowy',
  TRIPLE: 'Trzyosobowy',
  APARTMENT: 'Czteroosobowy',
};

const amenityIcons: Record<string, string> = {
  wifi: '📶', car: '🅿️', waves: '🏊', utensils: '🍽️',
  dumbbell: '💪', snowflake: '❄️', sparkles: '✨', bell: '🛎️',
};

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

interface PhotoItem {
  id: number;
  url: string;
  altText: string;
  orderNum: number;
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

  // Edycja per typ — który typ jest aktualnie edytowany
  const [editingType, setEditingType] = useState<string | null>(null);
  const [editTypeData, setEditTypeData] = useState({
    pricePerNight: 200,
    capacity: 1,
    maxStay: 14,
    description: '',
  });

  // Formularz dodawania nowego pokoju danego typu
  const [addingType, setAddingType] = useState<string | null>(null);
  const [addTypeData, setAddTypeData] = useState({
    pricePerNight: 200,
    capacity: 1,
    maxStay: 14,
    description: '',
  });
  const [addDescError, setAddDescError] = useState('');

  // === Zdjęcia ===
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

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
        // Załaduj zdjęcia
        if (hotel.photos) {
          setPhotos(hotel.photos);
        }
      } catch {
        setError('Nie znaleziono hotelu');
      }
    };
    fetchHotel();
  }, [id]);

  // Pobierz pokoje hotelu (tryb edycji) — przez endpoint admina, który zwraca surowe pokoje
  const refreshRooms = async () => {
    if (!id) return;
    try {
      const response = await api.get(`/admin/hotels/${id}`);
      setRooms(response.data.rooms || []);
    } catch {
      console.error('Błąd pobierania pokoi');
    }
  };

  useEffect(() => {
    if (!id) return;
    refreshRooms();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  setError('');

  try {
    if (isEditing) {
      await api.put(`/admin/hotels/${id}`, form);
      navigate('/admin/hotels');
      } else {
        const response = await api.post('/admin/hotels', form);
        const newHotelId = response.data.hotel.id;

        // Upload oczekujących zdjęć
        if (pendingFiles.length > 0) {
          for (const file of pendingFiles) {
            const formData = new FormData();
            formData.append('photo', file);
            await api.post(`/admin/hotels/${newHotelId}/photos`, formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
            });
          }
        }

        navigate(`/admin/hotels/${newHotelId}/edit`);
      }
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

  const handleStartAddType = (type: string) => {
    const first = rooms.find((r) => r.type === type);
    setAddTypeData(
      first
        ? { pricePerNight: first.pricePerNight, capacity: first.capacity, maxStay: first.maxStay, description: first.description }
        : { pricePerNight: 200, capacity: ROOM_CAPACITY_MAX[type], maxStay: 14, description: '' }
    );
    setAddDescError('');
    setAddingType(type);
    setEditingType(null);
  };

  const handleAddRoomOfType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingType) return;

    const roomsOfAddingType = rooms.filter((r) => r.type === addingType);
    let descriptionToUse: string;

    if (roomsOfAddingType.length > 0) {
      descriptionToUse = roomsOfAddingType[0].description;
    } else {
      if (!addTypeData.description.trim()) {
        setAddDescError('Opis jest wymagany dla nowego typu pokoju.');
        return;
      }
      descriptionToUse = addTypeData.description.trim();
    }

    try {
      await api.post(`/admin/hotels/${id}/rooms`, {
        type: addingType,
        description: descriptionToUse,
        pricePerNight: Number(addTypeData.pricePerNight),
        capacity: Number(addTypeData.capacity),
        maxStay: Number(addTypeData.maxStay),
      });
      await refreshRooms();
      setAddingType(null);
      setAddDescError('');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Błąd dodawania pokoju');
    }
  };

  const handleStartEditType = (type: string) => {
    const first = rooms.find((r) => r.type === type);
    if (first) {
      setEditTypeData({ pricePerNight: first.pricePerNight, capacity: first.capacity, maxStay: first.maxStay, description: first.description });
    }
    setEditingType(type);
    setAddingType(null);
  };

  const handleUpdateRoomType = async (type: string) => {
    const roomsOfType = rooms.filter((r) => r.type === type);
    try {
      await Promise.all(
        roomsOfType.map((room) =>
          api.put(`/admin/rooms/${room.id}`, {
            description: editTypeData.description,
            pricePerNight: Number(editTypeData.pricePerNight),
            capacity: Number(editTypeData.capacity),
            maxStay: Number(editTypeData.maxStay),
          })
        )
      );
      await refreshRooms();
      setEditingType(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Błąd edycji pokoi');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const files = e.target.files;
  if (!files) return;

  // Tryb tworzenia — zapisz pliki lokalnie, upload po utworzeniu hotelu
  if (!id) {
    const fileArray = Array.from(files);
    setPendingFiles((prev) => [...prev, ...fileArray]);
    e.target.value = '';
    return;
  }

  // Tryb edycji — upload natychmiast
  setUploading(true);
  try {
    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append('photo', file);
      await api.post(`/admin/hotels/${id}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    const response = await api.get(`/admin/hotels/${id}`);
    setPhotos(response.data.photos || []);
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    alert(error.response?.data?.message || 'Błąd uploadu zdjęcia');
  } finally {
    setUploading(false);
    e.target.value = '';
  }
};

const handleDeleteRoom = async (roomId: number) => {
  if (!confirm('Czy na pewno chcesz usunąć ten pokój?')) return;
  try {
    await api.delete(`/admin/rooms/${roomId}`);
    setRooms((prev) => prev.filter((r) => r.id !== roomId));
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    alert(error.response?.data?.message || 'Błąd usuwania pokoju');
  }
};

const handlePhotoDelete = async (photoId: number) => {
  if (!confirm('Czy na pewno chcesz usunąć to zdjęcie?')) return;
  try {
    await api.delete(`/admin/photos/${photoId}`);
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  } catch (err: unknown) {
    const error = err as { response?: { data?: { message?: string } } };
    alert(error.response?.data?.message || 'Błąd usuwania zdjęcia');
  }
};

const removePendingFile = (index: number) => {
  setPendingFiles((prev) => prev.filter((_, i) => i !== index));
};

  return (
    <AdminLayout>
      <button
        onClick={() => navigate(-1)}
        className="text-blue-600 hover:underline text-sm mb-4 inline-block"
      >
        &larr; Wróć
      </button>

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
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.amenityIds.includes(amenity.id)}
                  onChange={() => toggleAmenity(amenity.id)}
                  className="hidden"
                />
                {amenityIcons[amenity.icon || ''] || '•'} {amenity.name}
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
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Pokoje ({rooms.length})</h2>

          {(['SINGLE', 'DOUBLE', 'TRIPLE', 'APARTMENT'] as const).map((type) => {
            const roomsOfType = rooms.filter((r) => r.type === type);
            const first = roomsOfType[0];
            const isEditingThis = editingType === type;
            const isAddingThis = addingType === type;

            return (
              <div key={type} className="mb-5 border border-gray-200 rounded-xl overflow-hidden">
                {/* Nagłówek typu */}
                <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-gray-800">{roomTypeLabel[type]}</span>
                    <span className="text-gray-400 text-sm ml-2">
                      ({roomsOfType.length} {roomsOfType.length === 1 ? 'pokój' : 'pokoi'})
                    </span>
                    {first && (
                      <span className="text-gray-500 text-xs ml-3">
                        {first.pricePerNight} PLN/noc &bull; maks. {first.maxStay} nocy
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {roomsOfType.length > 0 && (
                      <button
                        type="button"
                        onClick={() => isEditingThis ? setEditingType(null) : handleStartEditType(type)}
                        className="text-xs font-medium text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50 transition"
                      >
                        {isEditingThis ? 'Anuluj edycję' : 'Edytuj typ'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => isAddingThis ? setAddingType(null) : handleStartAddType(type)}
                      className="text-xs font-medium text-green-600 hover:text-green-800 px-2 py-1 rounded hover:bg-green-50 transition"
                    >
                      {isAddingThis ? 'Anuluj' : '+ Dodaj pokój'}
                    </button>
                  </div>
                </div>

                {/* Lista numerów pokoi */}
                {roomsOfType.length > 0 && (
                  <div className="px-4 py-2 flex flex-wrap gap-2 border-b border-gray-100">
                    {roomsOfType
                      .slice()
                      .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }))
                      .map((room) => (
                        <div key={room.id} className="flex items-center gap-1 bg-white border border-gray-200 rounded px-2 py-1 text-sm">
                          <span className="text-gray-700 font-mono">{room.roomNumber}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(room.id)}
                            className="text-red-400 hover:text-red-600 ml-1 leading-none"
                            title="Usuń pokój"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                {roomsOfType.length === 0 && !isAddingThis && (
                  <div className="px-4 py-3 text-sm text-gray-400">
                    Brak pokoi tego typu.{' '}
                    <button
                      type="button"
                      onClick={() => handleStartAddType(type)}
                      className="text-green-600 hover:underline"
                    >
                      Dodaj pierwszy pokój
                    </button>
                  </div>
                )}

                {/* Formularz edycji typu */}
                {isEditingThis && (
                  <div className="bg-blue-50 border-t border-blue-100 p-4">
                    <p className="text-xs text-blue-700 mb-3 font-medium">
                      Edycja dotyczy wszystkich {roomsOfType.length} pokoi tego typu
                    </p>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Cena/noc (PLN)</label>
                        <input
                          type="number"
                          value={editTypeData.pricePerNight}
                          onChange={(e) => setEditTypeData({ ...editTypeData, pricePerNight: Number(e.target.value) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Pojemność (max {ROOM_CAPACITY_MAX[type]})
                        </label>
                        <input
                          type="number"
                          value={editTypeData.capacity}
                          onChange={(e) => setEditTypeData({ ...editTypeData, capacity: Math.min(Number(e.target.value), ROOM_CAPACITY_MAX[type]) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                          max={ROOM_CAPACITY_MAX[type]}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Max pobyt (1–14 nocy)</label>
                        <input
                          type="number"
                          value={editTypeData.maxStay}
                          onChange={(e) => setEditTypeData({ ...editTypeData, maxStay: Math.min(Math.max(1, Number(e.target.value)), 14) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                          max="14"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Opis</label>
                        <input
                          type="text"
                          value={editTypeData.description}
                          onChange={(e) => setEditTypeData({ ...editTypeData, description: e.target.value })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateRoomType(type)}
                        className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700 transition"
                      >
                        Zapisz zmiany
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingType(null)}
                        className="bg-gray-200 text-gray-700 px-4 py-1.5 rounded text-sm hover:bg-gray-300 transition"
                      >
                        Anuluj
                      </button>
                    </div>
                  </div>
                )}

                {/* Formularz dodawania pokoju danego typu */}
                {isAddingThis && (
                  <form onSubmit={handleAddRoomOfType} className="bg-green-50 border-t border-green-100 p-4">
                    <p className="text-xs text-green-700 mb-3 font-medium">
                      Nowy pokój otrzyma automatyczny numer w serii {type === 'SINGLE' ? '1xx' : type === 'DOUBLE' ? '2xx' : type === 'TRIPLE' ? '3xx' : '4xx'}
                    </p>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Cena/noc (PLN)</label>
                        <input
                          type="number"
                          value={addTypeData.pricePerNight}
                          onChange={(e) => setAddTypeData({ ...addTypeData, pricePerNight: Number(e.target.value) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Pojemność (max {ROOM_CAPACITY_MAX[type]})
                        </label>
                        <input
                          type="number"
                          value={addTypeData.capacity}
                          onChange={(e) => setAddTypeData({ ...addTypeData, capacity: Math.min(Number(e.target.value), ROOM_CAPACITY_MAX[type]) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                          max={ROOM_CAPACITY_MAX[type]}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Max pobyt (1–14 nocy)</label>
                        <input
                          type="number"
                          value={addTypeData.maxStay}
                          onChange={(e) => setAddTypeData({ ...addTypeData, maxStay: Math.min(Math.max(1, Number(e.target.value)), 14) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                          max="14"
                          required
                        />
                      </div>
                    </div>
                    {roomsOfType.length === 0 && (
                      <div className="mb-3">
                        <label className="block text-xs font-medium text-gray-600 mb-1">Opis typu pokoju</label>
                        <input
                          type="text"
                          value={addTypeData.description}
                          onChange={(e) => { setAddTypeData({ ...addTypeData, description: e.target.value }); setAddDescError(''); }}
                          className={`w-full border rounded px-2 py-1.5 text-sm ${addDescError ? 'border-red-400' : 'border-gray-300'}`}
                          placeholder="np. Przytulny pokój jednoosobowy z widokiem na miasto"
                        />
                        {addDescError && <p className="text-red-500 text-xs mt-1">{addDescError}</p>}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="bg-green-600 text-white px-4 py-1.5 rounded text-sm hover:bg-green-700 transition"
                      >
                        Dodaj pokój
                      </button>
                      <button
                        type="button"
                        onClick={() => { setAddingType(null); setAddDescError(''); }}
                        className="bg-gray-200 text-gray-700 px-4 py-1.5 rounded text-sm hover:bg-gray-300 transition"
                      >
                        Anuluj
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
      {/* Sekcja zdjęć */}
        <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mt-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Zdjęcia ({isEditing ? photos.length : pendingFiles.length})
            </h2>
            <label className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition cursor-pointer">
              {uploading ? 'Przesyłanie...' : '+ Dodaj zdjęcia'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handlePhotoUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>

          {/* Tryb edycji — zdjęcia z serwera */}
          {isEditing && photos.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {photos.map((photo) => (
                <div key={photo.id} className="relative group rounded-lg overflow-hidden">
                  <img
                    src={photo.url}
                    alt={photo.altText}
                    className="w-full h-32 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
                    <button
                      onClick={() => handlePhotoDelete(photo.id)}
                      className="text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition"
                    >
                      Usuń
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 truncate px-1">{photo.altText}</p>
                </div>
              ))}
            </div>
          )}

          {/* Tryb tworzenia — podgląd oczekujących plików */}
          {!isEditing && pendingFiles.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {pendingFiles.map((file, index) => (
                <div key={index} className="relative group rounded-lg overflow-hidden">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="w-full h-32 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
                    <button
                      onClick={() => removePendingFile(index)}
                      className="text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition"
                    >
                      Usuń
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1 truncate px-1">{file.name}</p>
                </div>
              ))}
            </div>
          )}

          {((isEditing && photos.length === 0) || (!isEditing && pendingFiles.length === 0)) && (
            <p className="text-gray-400 text-sm">Brak zdjęć — dodaj pierwsze zdjęcie hotelu</p>
          )}
        </div>
    </AdminLayout>
  );
}