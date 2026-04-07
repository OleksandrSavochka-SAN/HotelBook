import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Test route
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'OK',
    message: 'HotelBook API is running',
    timestamp: new Date().toISOString()
  });
});

export default app;