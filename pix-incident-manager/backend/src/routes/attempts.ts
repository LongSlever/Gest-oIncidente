/**
 * Rotas: /incidents/:id/attempts
 * Objetivo: registrar e listar tentativas de cobrança por incidente.
 * Notas:
 *  - Precisamos tipar req.params para o TS saber que existe "id".
 *  - mergeParams: true permite ler ":id" herdado do path montado no app.
 */
import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { z } from 'zod';

// Tipagem dos params da rota: /incidents/:id/attempts
type IncParams = { id: string };

// Cria router herdando os params do caminho pai (/incidents/:id/attempts)
const router = Router({ mergeParams: true });

/** Validação do corpo da tentativa */
const createSchema = z.object({
  providerCode: z.string().optional(),
  providerMsg: z.string().optional(),
  success: z.boolean().optional(),
  tid: z.string().optional(),
  endToEndId: z.string().optional(),
  responseAt: z.string().datetime().optional()
});

/** Calcula o próximo número de tentativa daquele incidente (1, 2, 3...). */
async function nextAttemptNo(incidentId: string) {
  const count = await prisma.paymentAttempt.count({ where: { incidentId } });
  return count + 1;
}

/**
 * GET /incidents/:id/attempts
 * Lista tentativas de um incidente, em ordem crescente (1,2,3...).
 */
router.get('/', async (req: Request<IncParams>, res: Response) => {
  const { id: incidentId } = req.params;

  // valida incidente
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) return res.status(404).json({ error: 'Incident not found' });

  const attempts = await prisma.paymentAttempt.findMany({
    where: { incidentId },
    orderBy: { attemptNo: 'asc' }
  });

  res.json(attempts);
});

/**
 * POST /incidents/:id/attempts
 * Cria uma nova tentativa para o incidente informado.
 * Regras:
 *  - attemptNo auto-incrementa por incidente
 *  - registra evento de auditoria
 *  - se success=true, marca incidente como liquidado (settledAt/SETTLED)
 */
router.post('/', async (req: Request<IncParams>, res: Response) => {
  const { id: incidentId } = req.params;

  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Dados inválidos', detalhes: parsed.error.flatten() });
  }

  // valida incidente
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) return res.status(404).json({ error: 'Incident not found' });

  // calcula próximo número de tentativa
  const attemptNo = await nextAttemptNo(incidentId);

  const created = await prisma.paymentAttempt.create({
    data: {
      incidentId,
      attemptNo,
      providerCode: parsed.data.providerCode,
      providerMsg: parsed.data.providerMsg,
      success: parsed.data.success,
      tid: parsed.data.tid,
      endToEndId: parsed.data.endToEndId,
      responseAt: parsed.data.responseAt ? new Date(parsed.data.responseAt) : undefined
    }
  });

  // Auditoria: evento no incidente
  await prisma.incidentEvent.create({
    data: {
      incidentId,
      type: 'THIRD_PARTY_UPDATE',
      note: `Tentativa #${attemptNo} registrada (success=${parsed.data.success ?? 'null'})`
    }
  });

  // Se sucesso, marcar incidente como liquidado
  if (parsed.data.success === true) {
    await prisma.incident.update({
      where: { id: incidentId },
      data: { settledAt: new Date(), settlementStatus: 'SETTLED' }
    });
  }

  res.status(201).json(created);
});

export default router;
