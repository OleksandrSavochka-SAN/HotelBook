import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-600">HotelBook</h1>
          <nav className="flex gap-4 items-center">
            {user ? (
              <>
                <span className="text-gray-600">
                  {user.firstName} {user.lastName}
                  <span className="ml-2 text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">
                    {user.role}
                  </span>
                </span>
                <span className="text-gray-600">
                  Portfel: {user.walletBalance.toFixed(2)} PLN
                </span>
                <button
                  onClick={logout}
                  className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition"
                >
                  Wyloguj
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
                >
                  Zaloguj się
                </Link>
                <Link
                  to="/register"
                  className="bg-gray-200 text-gray-700 px-4 py-2 rounded hover:bg-gray-300 transition"
                >
                  Zarejestruj się
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center">
          <h2 className="text-4xl font-bold text-gray-800 mb-4">
            Znajdź idealny hotel w Polsce
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Warszawa • Kraków • Gdańsk • Wrocław • Poznań
          </p>

          <div className="bg-white rounded-lg shadow-md p-6 max-w-2xl mx-auto">
            <p className="text-gray-500 text-lg">
              Wyszukiwarka hoteli — już wkrótce (Etap 3)
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}