// Układ panelu administracyjnego — Navbar + boczny sidebar z linkami do sekcji admina.
import { Link, useLocation } from 'react-router-dom';
import Navbar from './Navbar';

interface Props {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: Props) {
  const location = useLocation();

  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: '📊' },
    { path: '/admin/hotels', label: 'Hotele', icon: '🏨' },
    { path: '/admin/reservations', label: 'Rezerwacje', icon: '📋' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white shadow-sm min-h-[calc(100vh-64px)] shrink-0 hidden lg:block">
          <div className="p-4">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Panel admina</h2>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      isActive
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <span>{item.icon}</span>
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}