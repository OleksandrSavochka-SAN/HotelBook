// Singleton klienta Prisma — jeden współdzielony egzemplarz ORM dla całej aplikacji.
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default prisma;