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
  APARTMENT: 'Apartament',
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
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [roomForm, setRoomForm] = useState({
    type: 'SINGLE',
    description: '',
    pricePerNight: 200,
    capacity: 1,
    maxStay: 14,
    roomNumber: '',
  });

  const [editingRoomId, setEditingRoomId] = useState<number | null>(null);
  const [editRoomData, setEditRoomData] = useState({
    type: 'SINGLE',
    roomNumber: '',
    pricePerNight: 200,
    capacity: 1,
    maxStay: 14,
    description: '',
  });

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

  const handleEditRoom = (room: RoomItem) => {
    setEditingRoomId(room.id);
    setEditRoomData({
      type: room.type,
      roomNumber: room.roomNumber,
      pricePerNight: room.pricePerNight,
      capacity: room.capacity,
      maxStay: room.maxStay,
      description: room.description,
    });
    setShowRoomForm(false);
  };

  const handleUpdateRoom = async () => {
    if (!editingRoomId) return;
    try {
      await api.put(`/admin/rooms/${editingRoomId}`, {
        ...editRoomData,
        pricePerNight: Number(editRoomData.pricePerNight),
        capacity: Number(editRoomData.capacity),
        maxStay: Number(editRoomData.maxStay),
      });
      const response = await api.get(`/hotels/${id}/rooms`);
      setRooms(response.data);
      setEditingRoomId(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      alert(error.response?.data?.message || 'Błąd edycji pokoju');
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
                    onChange={(e) => {
                      const t = e.target.value;
                      setRoomForm({ ...roomForm, type: t, capacity: Math.min(roomForm.capacity, ROOM_CAPACITY_MAX[t]) });
                    }}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                  >
                    <option value="SINGLE">Jednoosobowy</option>
                    <option value="DOUBLE">Dwuosobowy</option>
                    <option value="TRIPLE">Trzyosobowy</option>
                    <option value="APARTMENT">Apartament (do 4 os.)</option>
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
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Pojemność (max {ROOM_CAPACITY_MAX[roomForm.type]})
                  </label>
                  <input
                    type="number"
                    value={roomForm.capacity}
                    onChange={(e) => setRoomForm({ ...roomForm, capacity: Math.min(Number(e.target.value), ROOM_CAPACITY_MAX[roomForm.type]) })}
                    className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                    min="1"
                    max={ROOM_CAPACITY_MAX[roomForm.type]}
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
              <div key={room.id}>
                <div className="flex justify-between items-center bg-gray-50 p-3 rounded-lg text-sm">
                  <div>
                    <span className="font-medium text-gray-800">
                      {roomTypeLabel[room.type] ?? room.type}
                    </span>
                    <span className="text-gray-500 ml-2">#{room.roomNumber}</span>
                    <span className="text-gray-400 ml-2">— {room.description}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-medium text-gray-800">{room.pricePerNight} PLN/noc</span>
                    <span className="text-gray-400">({room.capacity} os.)</span>
                    <button
                      onClick={() => editingRoomId === room.id ? setEditingRoomId(null) : handleEditRoom(room)}
                      className="text-xs font-medium text-blue-500 hover:text-blue-700"
                    >
                      {editingRoomId === room.id ? 'Anuluj' : 'Edytuj'}
                    </button>
                    <button
                      onClick={() => handleDeleteRoom(room.id)}
                      className="text-xs font-medium text-red-500 hover:text-red-700"
                    >
                      Usuń
                    </button>
                  </div>
                </div>

                {editingRoomId === room.id && (
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mt-1">
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Typ</label>
                        <select
                          value={editRoomData.type}
                          onChange={(e) => {
                            const t = e.target.value;
                            setEditRoomData({ ...editRoomData, type: t, capacity: Math.min(editRoomData.capacity, ROOM_CAPACITY_MAX[t]) });
                          }}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                        >
                          <option value="SINGLE">Jednoosobowy</option>
                          <option value="DOUBLE">Dwuosobowy</option>
                          <option value="TRIPLE">Trzyosobowy</option>
                          <option value="APARTMENT">Apartament (do 4 os.)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Nr pokoju</label>
                        <input
                          type="text"
                          value={editRoomData.roomNumber}
                          onChange={(e) => setEditRoomData({ ...editRoomData, roomNumber: e.target.value })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Cena/noc (PLN)</label>
                        <input
                          type="number"
                          value={editRoomData.pricePerNight}
                          onChange={(e) => setEditRoomData({ ...editRoomData, pricePerNight: Number(e.target.value) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Pojemność (max {ROOM_CAPACITY_MAX[editRoomData.type]})
                        </label>
                        <input
                          type="number"
                          value={editRoomData.capacity}
                          onChange={(e) => setEditRoomData({ ...editRoomData, capacity: Math.min(Number(e.target.value), ROOM_CAPACITY_MAX[editRoomData.type]) })}
                          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                          min="1"
                          max={ROOM_CAPACITY_MAX[editRoomData.type]}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">Opis</label>
                      <input
                        type="text"
                        value={editRoomData.description}
                        onChange={(e) => setEditRoomData({ ...editRoomData, description: e.target.value })}
                        className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                      />
                    </div>
                    <div className="mb-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">Max pobyt (noce)</label>
                      <input
                        type="number"
                        value={editRoomData.maxStay}
                        onChange={(e) => setEditRoomData({ ...editRoomData, maxStay: Number(e.target.value) })}
                        className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm"
                        min="1"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleUpdateRoom}
                        className="bg-blue-600 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-700 transition"
                      >
                        Zapisz zmiany
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRoomId(null)}
                        className="bg-gray-200 text-gray-700 px-4 py-1.5 rounded text-sm hover:bg-gray-300 transition"
                      >
                        Anuluj
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {rooms.length === 0 && <p className="text-gray-400 text-sm">Brak pokoi</p>}
          </div>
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