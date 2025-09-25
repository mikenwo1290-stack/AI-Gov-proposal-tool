import { PrismaClient } from '@prisma/client';
import { env, isDevelopment, isProduction } from '@gov-proposal-ai/shared';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export const prisma = globalThis.prisma || new PrismaClient({
  log: isDevelopment() ? ['query', 'error', 'warn'] : ['error'],
});

if (!isProduction()) {
  globalThis.prisma = prisma;
}
