import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './utils/prisma';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    // Test połączenia z bazą danych
    await prisma.$queryRaw`SELECT 1 AS result`;

    res.json({
      status: 'OK',
      message: 'HotelBook API is running',
      database: 'Connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'ERROR',
      message: 'HotelBook API is running but database connection failed',
      database: 'Disconnected',
      timestamp: new Date().toISOString()
    });
  }
});

export default app;