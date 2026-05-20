// Strażnik trasy admin — wymaga zalogowania i roli ADMIN; pozostałych przekierowuje na stronę główną.
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export default function AdminRoute({ children }: Props) {
  const { user, isAdmin } = useAuth(); // Pobiera dane zalogowanego użytkownika z AuthContext

  if (!user) { // Przypadek 1: nikt nie jest zalogowany → idź się logować
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) { // Przypadek 2: zalogowany, ale nie admin → na stronę główną
    return <Navigate to="/" replace />;
  }

  return <>{children}</>; // Przypadek 3: zalogowany admin → pokaż stronę
}