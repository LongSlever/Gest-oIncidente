import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

/** ================= Schemas ================= */
const listQuerySchema = z.object({
  status: z.string().optional(),
  clientExternalId: z.string().optional(),
  providerSlug: z.string().optional(), // filtro por provider
});

const createSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(3),

  // cliente (autocreate se não existir)
  clientExternalId: z.string().min(1),
  clientName: z.string().min(2).optional(),
  contactEmail: z.string().email().optional(),

  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  source: z.enum(['MANUAL', 'INTEGRATION', 'IMPORT']).default('MANUAL'),

  errorCodeCode: z.string().optional(),
  providerSlug: z.string().optional(),
});

// atualização parcial; strings vazias limpam relacionamentos
const updateSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().min(3).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  status: z.enum([
    'OPEN',
    'IN_ANALYSIS',
    'WAITING_THIRD_PARTY',
    'WAITING_CLIENT',
    'RESOLVED',
    'CANCELLED',
  ]).optional(),
  source: z.enum(['MANUAL', 'INTEGRATION', 'IMPORT']).optional(),

  // relacionamentos
  providerSlug: z.string().optional(),   // "" => limpar provider
  errorCodeCode: z.string().optional(),  // "" => limpar errorCode
  clientExternalId: z.string().optional() // troca de cliente (autocreate se novo)
});

/** ================= GET /incidents (lista) =================
 * Filtros: ?status=OPEN&clientExternalId=alpha-001&providerSlug=banco-x
 */
router.get('/', async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Parâmetros inválidos' });
  }
  const { status, clientExternalId, providerSlug } = parsed.data;

  const where: any = {};
  if (status) where.status = status as any;
  if (clientExternalId) where.client = { externalId: clientExternalId };
  if (providerSlug) where.provider = { slug: providerSlug };

  const items = await prisma.incident.findMany({
    where,
    orderBy: { openedAt: 'desc' },
    include: {
      client: true,
      errorCode: true,
      provider: true,
    },
  });

  res.json(items);
});

/** ================= GET /incidents/:id (detalhe) ================= */
router.get('/:id', async (req, res) => {
  const item = await prisma.incident.findUnique({
    where: { id: req.params.id },
    include: { client: true, errorCode: true, provider: true },
  });
  if (!item) return res.status(404).json({ error: 'Incident not found' });
  res.json(item);
});

/** ================= POST /incidents (criação) =================
 * Cria incidente e autocadastra o cliente se não existir.
 */
router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Dados inválidos', detalhes: parsed.error.flatten() });
  }

  const {
    title, description,
    clientExternalId, clientName, contactEmail,
    priority, source,
    errorCodeCode, providerSlug,
  } = parsed.data;

  try {
    // cliente: find or create
    let client = await prisma.client.findUnique({ where: { externalId: clientExternalId } });
    if (!client) {
      client = await prisma.client.create({
        data: {
          externalId: clientExternalId,
          name: clientName ?? clientExternalId,
          contactEmail,
        },
      });
    }

    // errorCode opcional por code legível
    let errorCodeId: string | undefined;
    if (errorCodeCode) {
      const ec = await prisma.errorCode.findUnique({ where: { code: errorCodeCode } });
      if (ec) errorCodeId = ec.id;
    }

    // provider opcional por slug
    let providerId: string | undefined;
    if (providerSlug) {
      const prov = await prisma.provider.findUnique({ where: { slug: providerSlug } });
      if (prov) providerId = prov.id;
    }

    const created = await prisma.incident.create({
      data: {
        title,
        description,
        clientId: client.id,
        priority,
        source,
        errorCodeId,
        providerId,
      },
      include: { client: true, errorCode: true, provider: true },
    });

    res.status(201).json(created);
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return res.status(409).json({ error: 'Conflito de unicidade' });
    }
    res.status(500).json({ error: 'Erro ao criar incidente' });
  }
});

/** ================= PATCH /incidents/:id (update parcial) =================
 * - Permite atualizar campos básicos
 * - providerSlug/errorCodeCode aceitam "" para limpar relacionamento
 * - clientExternalId troca o cliente; autocreate se não existir
 */
router.patch('/:id', async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Dados inválidos', detalhes: parsed.error.flatten() });
  }

  const id = req.params.id;
  const {
    title, description, priority, status, source,
    providerSlug, errorCodeCode, clientExternalId,
  } = parsed.data;

  try {
    // Resolve relacionamentos
    let providerId: string | null | undefined;
    if (providerSlug !== undefined) {
      if (!providerSlug) providerId = null; // limpar
      else {
        const prov = await prisma.provider.findUnique({ where: { slug: providerSlug } });
        providerId = prov ? prov.id : null;  // se não achar, limpa
      }
    }

    let errorCodeId: string | null | undefined;
    if (errorCodeCode !== undefined) {
      if (!errorCodeCode) errorCodeId = null; // limpar
      else {
        const ec = await prisma.errorCode.findUnique({ where: { code: errorCodeCode } });
        errorCodeId = ec ? ec.id : null;
      }
    }

    let clientId: string | undefined;
    if (clientExternalId !== undefined) {
      let client = await prisma.client.findUnique({ where: { externalId: clientExternalId } });
      if (!client) {
        client = await prisma.client.create({
          data: { externalId: clientExternalId, name: clientExternalId },
        });
      }
      clientId = client.id;
    }

    const updated = await prisma.incident.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(priority !== undefined && { priority }),
        ...(status !== undefined && { status }),
        ...(source !== undefined && { source }),
        ...(providerId !== undefined && { providerId }), // aceita null para limpar
        ...(errorCodeId !== undefined && { errorCodeId }),
        ...(clientId !== undefined && { clientId }),
      },
      include: { client: true, errorCode: true, provider: true },
    });

    res.json(updated);
  } catch (e) {
    return res.status(404).json({ error: 'Incident not found' });
  }
});

/** ================= DELETE /incidents/:id (exclusão) =================
 * Remove dependências antes de apagar o incidente (evita erro de FK).
 * Se você preferir soft delete, troque por um update de `isDeleted`.
 */
router.delete('/:id', async (req, res) => {
  const id = req.params.id;

  try {
    await prisma.$transaction([
      prisma.attachment.deleteMany({ where: { incidentId: id } }),
      prisma.incidentEvent.deleteMany({ where: { incidentId: id } }),
      prisma.paymentAttempt.deleteMany({ where: { incidentId: id } }),
      prisma.incident.delete({ where: { id } }),
    ]);
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Incident not found' });
  }
});

export default router;
