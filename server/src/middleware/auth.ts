// Middleware autentykacji i autoryzacji — weryfikacja tokenów JWT i kontrola ról użytkowników.
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types/auth';
import { ROLES } from '../utils/constants';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

// Rozszerzenie typu Request o dane użytkownika
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// Middleware — wymaga zalogowania
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Brak tokena autoryzacyjnego' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Nieprawidłowy lub wygasły token' });
  }
}

// Middleware — wymaga roli admina
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== ROLES.ADMIN) {
    res.status(403).json({ message: 'Brak uprawnień — wymagana rola administratora' });
    return;
  }
  next();
}

// Opcjonalna autentykacja — nie odrzuca, jeśli brak tokena
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Brak tokena — kontynuuj bez user
    return next();
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    (req as any).user = decoded;
  } catch {
    // Token nieprawidłowy — kontynuuj bez user (nie odrzucaj)
  }
  next();
}