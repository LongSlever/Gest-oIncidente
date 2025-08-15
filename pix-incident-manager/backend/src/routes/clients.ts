/**
 * Rotas: /clients
 * Objetivo: CRUD de clientes e lookup por externalId.
 * Por quê? Facilita criar incidentes sem precisar abrir o banco para pegar clientId.
 *
 * Endpoints:
 *  - GET    /clients                         -> lista (filtros ?name=&includeInactive=)
 *  - GET    /clients/lookup/by-external      -> busca por externalId (?externalId=demo-1)
 *  - GET    /clients/:id                     -> detalhe
 *  - GET    /clients/:id/incidents           -> incidentes do cliente
 *  - POST   /clients                         -> cria
 *  - PATCH  /clients/:id                     -> atualiza
 *  - PATCH  /clients/:id/deactivate          -> soft delete (isActive=false)
 *  - DELETE /clients/:id                     -> hard delete (bloqueado se houver incidentes)
 */

import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

// =================== Schemas de validação ===================
const createSchema = z.object({
  name: z.string().min(2, 'Nome muito curto'),
  externalId: z.string().min(1).optional(),
  contactEmail: z.string().email().optional()
});

const updateSchema = createSchema.partial();

// =================== GET /clients ===================
// Lista clientes; filtros opcionais:
//  - ?name=alpha               (contains, case-insensitive)
//  - ?includeInactive=true     (por padrão retornamos apenas isActive=true)
router.get('/', async (req, res) => {
  const { name, includeInactive } = req.query;

  const where: any = {};
  if (typeof name === 'string' && name.trim()) {
    where.name = { contains: name.trim(), mode: 'insensitive' };
  }

  const wantsInactive =
    typeof includeInactive === 'string' &&
    ['1', 'true', 'yes'].includes(includeInactive.toLowerCase());
  if (!wantsInactive) {
    where.isActive = true;
  }

  const clients = await prisma.client.findMany({
    where,
    orderBy: { createdAt: 'desc' }
  });
  res.json(clients);
});

// =================== GET /clients/lookup/by-external ===================
// IMPORTANTE: manter ANTES do /:id por causa da ordem do Express.
router.get('/lookup/by-external', async (req, res) => {
  const externalId = typeof req.query.externalId === 'string' ? req.query.externalId : undefined;
  if (!externalId) return res.status(400).json({ error: 'externalId é obrigatório' });

  const client = await prisma.client.findUnique({ where: { externalId } });
  if (!client) return res.status(404).json({ error: 'Client not found' });
  res.json(client);
});

// =================== GET /clients/:id ===================
// Detalhe de um cliente por ID.
router.get('/:id', async (req, res) => {
  const client = await prisma.client.findUnique({ where: { id: req.params.id } });
  if (!client) return res.status(404).json({ error: 'Client not found' });
  res.json(client);
});

/**
 * GET /clients/:id/incidents
 * Objetivo: listar todos os incidentes de um cliente específico.
 * Por quê? Tela de cliente precisa mostrar histórico completo.
 */
router.get('/:id/incidents', async (req, res) => {
  const client = await prisma.client.findUnique({ where: { id: req.params.id } });
  if (!client) return res.status(404).json({ error: 'Client not found' });

  const incidents = await prisma.incident.findMany({
    where: { clientId: req.params.id },
    orderBy: { openedAt: 'desc' },
    include: { errorCode: true }
  });
  res.json(incidents);
});

// =================== POST /clients ===================
// Cria um cliente com validação e trata conflito de externalId.
router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Dados inválidos', detalhes: parsed.error.flatten() });
  }

  try {
    const client = await prisma.client.create({ data: parsed.data });
    res.status(201).json(client);
  } catch (e: any) {
    if (e.code === 'P2002') {
      return res.status(409).json({ error: 'externalId já existe' });
    }
    res.status(500).json({ error: 'Erro ao criar cliente' });
  }
});

// =================== PATCH /clients/:id ===================
// Atualiza dados do cliente (nome, externalId, email). Trata conflito de externalId.
router.patch('/:id', async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Dados inválidos', detalhes: parsed.error.flatten() });
  }

  try {
    const updated = await prisma.client.update({
      where: { id: req.params.id },
      data: parsed.data
    });
    res.json(updated);
  } catch (e: any) {
    if (e.code === 'P2002') {
      return res.status(409).json({ error: 'externalId já existe' });
    }
    res.status(404).json({ error: 'Client not found' });
  }
});

/**
 * PATCH /clients/:id/deactivate
 * Objetivo: desativar cliente (soft delete).
 * Por quê? Mantém histórico e evita perder incidentes.
 */
router.patch('/:id/deactivate', async (req, res) => {
  try {
    const updated = await prisma.client.update({
      where: { id: req.params.id },
      data: { isActive: false }
    });
    res.json(updated);
  } catch {
    res.status(404).json({ error: 'Client not found' });
  }
});

/**
 * DELETE /clients/:id
 * Objetivo: exclusão definitiva (hard). Regras:
 *  - Se houver incidentes, bloqueia com 409 (prefira /deactivate).
 */
router.delete('/:id', async (req, res) => {
  const count = await prisma.incident.count({ where: { clientId: req.params.id } });
  if (count > 0) {
    return res
      .status(409)
      .json({ error: 'Cliente possui incidentes e não pode ser excluído (use /deactivate)' });
  }

  try {
    await prisma.client.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Client not found' });
  }
});

export default router;
