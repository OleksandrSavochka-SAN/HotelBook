import app from './app';

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`[HotelBook] Server running on http://localhost:${PORT}`);
  console.log(`[HotelBook] Health check: http://localhost:${PORT}/api/health`);
});