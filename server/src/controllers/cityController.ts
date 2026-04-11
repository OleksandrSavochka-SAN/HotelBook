import { Request, Response } from 'express';
import prisma from '../utils/prisma';

export async function getAllCities(_req: Request, res: Response): Promise<void> {
  try {
    const cities = await prisma.city.findMany({ orderBy: { name: 'asc' } });
    res.json(cities);
  } catch (error) {
    res.status(500).json({ message: 'Błąd pobierania miast' });
  }
}