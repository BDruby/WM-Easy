import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error'] : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/**
 * Resilient database query execution wrapper with exponential backoff
 */
export async function withDbRetry<T>(fn: (client: PrismaClient) => Promise<T>, retries = 3, delay = 800): Promise<T> {
  let lastError: any;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn(prisma);
    } catch (err: any) {
      lastError = err;
      const isConnectionError =
        err.message?.includes('Server has closed the connection') ||
        err.message?.includes("Can't reach database server") ||
        err.code === 'P1017' ||
        err.code === 'P1001';

      if (isConnectionError && attempt < retries) {
        console.warn(`[DB Retry] Attempt ${attempt}/${retries} failed with connection error. Retrying in ${delay}ms...`);
        try {
          await prisma.$disconnect();
        } catch (_) {}
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 1.5;
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export default prisma;
