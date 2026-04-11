import { useState } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function ProfilePage() {
  const { user, updateUserLocally } = useAuth();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Podaj prawidłową kwotę');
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

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Mój profil</h1>

        {/* Dane osobowe */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-gray-800 mb-4">Dane osobowe</h2>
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
        </div>

        {/* Portfel */}
        <div className="bg-white rounded-lg shadow-sm p-6">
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
              max="10000"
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
      </main>
    </div>
  );
}