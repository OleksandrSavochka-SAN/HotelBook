// Punkt wejścia serwera — inicjalizuje serwis e-mail i scheduler, nasłuchuje na porcie HTTP.
import app from './app';
import { initEmailService } from './services/emailService';
import { startScheduler } from './services/schedulerService';

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  console.log(`[HotelBook] Server running on http://localhost:${PORT}`);
  console.log(`[HotelBook] Health check: http://localhost:${PORT}/api/health`);

  // Inicjalizacja serwisu e-mail
  await initEmailService();

  // Uruchomienie schedulera
  startScheduler();
});