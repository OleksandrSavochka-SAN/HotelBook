// Profil użytkownika — edycja danych osobowych, zarządzanie portfelem i zmiana hasła.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateUserLocally } = useAuth();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // === Stany dla edycji profilu ===
  const [editMode, setEditMode] = useState(false);
  const [profileForm, setProfileForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
  });
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');

  // === Stany dla zmiany hasła ===
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // === Doładowanie portfela ===
  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Podaj prawidłową kwotę');
      return;
    }
    if (numAmount > 10000) {
      setError('Kwota nie może przekraczać 10 000 PLN');
      return;
    }

    setLoading(true);
    try {
      const res = await api.patch<{ walletBalance: number; message: string }>(
        '/user/wallet',
        { amount: numAmount }
      );
      updateUserLocally({ walletBalance: res.data.walletBalance });
      setMessage(res.data.message);
      setAmount('');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Błąd doładowania');
    } finally {
      setLoading(false);
    }
  };

  // === Edycja profilu ===
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage('');
    setProfileError('');

    try {
      const response = await api.put('/user/profile', profileForm);
      const updatedUser = response.data.user;
      updateUserLocally({ firstName: updatedUser.firstName, lastName: updatedUser.lastName });
      setProfileMessage('Profil zaktualizowany pomyślnie');
      setEditMode(false);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setProfileError(error.response?.data?.message || 'Błąd aktualizacji profilu');
    }
  };

  // === Zmiana hasła ===
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage('');
    setPasswordError('');

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Nowe hasła nie są takie same');
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordError('Nowe hasło musi mieć co najmniej 6 znaków');
      return;
    }

    try {
      await api.patch('/user/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordMessage('Hasło zmienione pomyślnie');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setPasswordError(error.response?.data?.message || 'Błąd zmiany hasła');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate(-1)}
          className="text-blue-600 hover:underline text-sm mb-4 inline-block"
        >
          &larr; Wróć
        </button>

        <h1 className="text-2xl font-bold text-gray-800 mb-6">Mój profil</h1>

        {/* ============ Dane osobowe ============ */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-800">Dane osobowe</h2>
            <button
              onClick={() => {
                setEditMode(!editMode);
                setProfileForm({ firstName: user.firstName, lastName: user.lastName });
                setProfileMessage('');
                setProfileError('');
              }}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {editMode ? 'Anuluj' : 'Edytuj'}
            </button>
          </div>

          {profileMessage && (
            <div className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">{profileMessage}</div>
          )}
          {profileError && (
            <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{profileError}</div>
          )}

          {editMode ? (
            <form onSubmit={handleUpdateProfile}>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Imię</label>
                  <input
                    type="text"
                    value={profileForm.firstName}
                    onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nazwisko</label>
                  <input
                    type="text"
                    value={profileForm.lastName}
                    onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
              >
                Zapisz zmiany
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Imię:</span>
                <p className="font-medium text-gray-800">{user.firstName}</p>
              </div>
              <div>
                <span className="text-gray-500">Nazwisko:</span>
                <p className="font-medium text-gray-800">{user.lastName}</p>
              </div>
              <div>
                <span className="text-gray-500">E-mail:</span>
                <p className="font-medium text-gray-800">{user.email}</p>
              </div>
              <div>
                <span className="text-gray-500">Rola:</span>
                <p className="font-medium text-gray-800">{user.role === 'ADMIN' ? 'Administrator' : 'Gość'}</p>
              </div>
            </div>
          )}
        </div>

        {/* ============ Portfel ============ */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-gray-800 mb-4">Portfel wirtualny</h2>

          <div className="bg-linear-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white mb-6">
            <p className="text-sm opacity-80 mb-1">Aktualne saldo</p>
            <p className="text-3xl font-bold">{user.walletBalance.toFixed(2)} PLN</p>
          </div>

          {message && (
            <div className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">{message}</div>
          )}
          {error && (
            <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>
          )}

          <form onSubmit={handleTopUp} className="flex gap-3">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Kwota doładowania (PLN)"
              min="1"
              step="1"
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Doładowuję...' : 'Doładuj'}
            </button>
          </form>
          <p className="text-xs text-gray-400 mt-2">Maksymalna kwota doładowania: 10 000 PLN</p>
        </div>

        {/* ============ Zmiana hasła ============ */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="font-semibold text-gray-800 mb-4">Zmiana hasła</h2>

          {passwordError && (
            <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{passwordError}</div>
          )}
          {passwordMessage && (
            <div className="bg-green-100 text-green-600 p-3 rounded-lg mb-4">{passwordMessage}</div>
          )}

          <form onSubmit={handleChangePassword}>
            <div className="space-y-3 max-w-md">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Obecne hasło</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nowe hasło</label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Potwierdź nowe hasło</label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-4 bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 transition"
            >
              Zmień hasło
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}