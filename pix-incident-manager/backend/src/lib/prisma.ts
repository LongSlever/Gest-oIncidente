/**
 * Prisma Client centralizado.
 * Por quê? Evitamos recriar cliente em cada arquivo e padronizamos o acesso ao banco.
 */
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();
