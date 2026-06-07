import { PrismaClient } from "@prisma/client";

// reuse the same client instance in dev (next.js hot-reloads otherwise
// create a new connection on every file change and exhaust the pool)
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
