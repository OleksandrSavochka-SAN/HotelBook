// Konfiguracja aplikacji Express — rejestracja middleware, tras API i endpointu health check.
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import prisma from './utils/prisma';
import authRoutes from './routes/auth';
import cityRoutes from './routes/cities';
import hotelRoutes from './routes/hotels';
import reservationRoutes from './routes/reservations';
import adminRoutes from './routes/admin';
import userRoutes from './routes/user';
import recommendationRoutes from './routes/recommendations';
import amenityRoutes from './routes/amenities';
import authGithubRouter from './routes/authGithub';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Pliki statyczne — zdjęcia hoteli
app.use('/images', express.static(path.join(__dirname, '../public/images')));

// Routes
app.use('/api/auth/github', authGithubRouter);
app.use('/api/auth', authRoutes);
app.use('/api/cities', cityRoutes);
app.use('/api/hotels', hotelRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/amenities', amenityRoutes);

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1 AS result`;
    res.json({
      status: 'OK',
      message: 'HotelBook API is running',
      database: 'Connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      status: 'ERROR',
      message: 'HotelBook API is running but database connection failed',
      database: 'Disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

export default app;