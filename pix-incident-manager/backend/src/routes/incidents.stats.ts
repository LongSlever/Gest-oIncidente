/**
 * Rotas: /incidents/stats
 * Objetivo: fornecer estatísticas rápidas para cards e gráficos.
 * Por quê? Evita o frontend baixar toda a lista só para contar.
 *
 * Query params (opcionais):
 *  - from: ISO date (inclusive)   ex.: 2025-08-01T00:00:00.000Z
 *  - to:   ISO date (inclusive)   ex.: 2025-08-31T23:59:59.999Z
 *  - clientId: string (cuid)
 *  - clientExternalId: string (resolve pra clientId)
 */
import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

function parseDate(s?: unknown): Date | undefined {
  if (typeof s !== 'string' || !s.trim()) return undefined;
  const d = new Date(s);
  return isNaN(d.getTime()) ? undefined : d;
}

/** Resolve clientId a partir de clientId ou clientExternalId (se vier). */
async function resolveClientFilter(q: any) {
  if (typeof q.clientId === 'string' && q.clientId) return q.clientId;
  if (typeof q.clientExternalId === 'string' && q.clientExternalId) {
    const c = await prisma.client.findUnique({ where: { externalId: q.clientExternalId } });
    if (!c) throw new Error('CLIENT_BY_EXTERNAL_NOT_FOUND');
    return c.id;
  }
  return undefined;
}

router.get('/', async (req: Request, res: Response) => {
  try {
    const from = parseDate(req.query.from);
    const to = parseDate(req.query.to);
    const clientId = await resolveClientFilter(req.query);

    const where: any = {};
    if (from || to) {
      where.openedAt = {};
      if (from) where.openedAt.gte = from;
      if (to) where.openedAt.lte = to;
    }
    if (clientId) where.clientId = clientId;

    // Totais
    const total = await prisma.incident.count({ where });

    // Por status
    const statuses = [
      'OPEN','IN_ANALYSIS','WAITING_THIRD_PARTY','WAITING_CLIENT','RESOLVED','CANCELLED'
    ] as const;
    const porStatus: Record<string, number> = {};
    await Promise.all(statuses.map(async (s) => {
      porStatus[s] = await prisma.incident.count({ where: { ...where, status: s as any } });
    }));

    // Por prioridade
    const prios = ['LOW','MEDIUM','HIGH','CRITICAL'] as const;
    const porPrioridade: Record<string, number> = {};
    await Promise.all(prios.map(async (p) => {
      porPrioridade[p] = await prisma.incident.count({ where: { ...where, priority: p as any } });
    }));

    res.json({ total, porStatus, porPrioridade });
  } catch (e: any) {
    if (e.message === 'CLIENT_BY_EXTERNAL_NOT_FOUND') {
      return res.status(404).json({ error: 'Cliente não encontrado (externalId)' });
    }
    res.status(500).json({ error: 'Erro ao calcular estatísticas' });
  }
});

export default router;
