import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { z } from 'zod';

const router = Router();

const createSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/i, 'Use letras, números e hífens'),
  apiBase: z.string().url().optional(),
});

const slugify = (s: string) =>
  s.toLowerCase().trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

router.get('/', async (_req, res) => {
  const list = await prisma.provider.findMany({ orderBy: { name: 'asc' } });
  res.json(list);
});

router.post('/', async (req, res) => {
  const data = createSchema.safeParse({
    ...req.body,
    slug: req.body.slug ? slugify(req.body.slug) : slugify(req.body.name ?? ''),
  });
  if (!data.success) {
    return res.status(400).json({ error: 'Dados inválidos', detalhes: data.error.flatten() });
  }
  try {
    const created = await prisma.provider.create({ data: data.data });
    res.status(201).json(created);
  } catch (e: any) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'slug já existe' });
    res.status(500).json({ error: 'Erro ao criar provider' });
  }
});

export default router;
