/**
 * Rotas: /error-codes
 * Objetivo: fornecer o catálogo de erros conhecidos, para registrar incidentes com contexto.
 * Por quê? Na criação/atualização de incidentes você pode oferecer um select com esses códigos.
 */
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// GET /error-codes -> lista todos, ordenados por code
router.get('/', async (_req, res) => {
  const codes = await prisma.errorCode.findMany({ orderBy: { code: 'asc' } });
  res.json(codes);
});

export default router;
