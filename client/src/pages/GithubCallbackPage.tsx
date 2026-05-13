// Strona callback GitHub OAuth — odbiera token z URL, zapisuje go i przekierowuje na stronę główną.
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function GithubCallbackPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token');

    if (!token) {
      navigate('/login');
      return;
    }

    localStorage.setItem('token', token);

    refreshUser().then(() => {
      navigate('/');
    });
  }, [navigate, refreshUser]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <p className="text-gray-600 text-lg">Trwa logowanie...</p>
    </div>
  );
}
