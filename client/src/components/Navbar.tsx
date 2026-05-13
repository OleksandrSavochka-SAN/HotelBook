// Górny pasek nawigacyjny — logo, linki, saldo portfela, przycisk Wyloguj i link do panelu admina.
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold text-blue-600 hover:text-blue-700 transition">
          HotelBook
        </Link>

        <nav className="flex gap-3 items-center">
          {user ? (
            <>
              <Link
                to="/profile"
                className="text-gray-600 hover:text-gray-900 transition text-sm"
              >
                {user.firstName} {user.lastName}
              </Link>
              <span className="text-sm text-green-700 bg-green-50 px-2 py-1 rounded">
                {user.walletBalance.toFixed(2)} PLN
              </span>
              <Link
                to="/reservations"
                className="text-gray-600 hover:text-gray-900 transition text-sm"
              >
                Moje rezerwacje
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="text-sm bg-purple-100 text-purple-800 px-2 py-1 rounded hover:bg-purple-200 transition"
                >
                  Admin
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="bg-red-500 text-white px-3 py-1.5 rounded text-sm hover:bg-red-600 transition"
              >
                Wyloguj
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="bg-blue-500 text-white px-4 py-1.5 rounded text-sm hover:bg-blue-600 transition"
              >
                Zaloguj się
              </Link>
              <Link
                to="/register"
                className="bg-gray-200 text-gray-700 px-4 py-1.5 rounded text-sm hover:bg-gray-300 transition"
              >
                Zarejestruj się
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}