/**
 * App HTTP Express.
 * Responsável por: middlewares de segurança, JSON, logs, e montagem das rotas.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';

import clientsRouter from './routes/clients.js';
import errorCodesRouter from './routes/errorCodes.js';
import incidentsRouter from './routes/incidents.js';
import providersRouter from './routes/providers.js';
import attemptsRouter from './routes/attempts.js';
import incidentsStatsRouter from './routes/incidents.stats.js';

export const createApp = () => {
  const app = express();

  // Segurança e utilidades básicas
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(pinoHttp());

  // Healthcheck
  app.get('/health', (_req, res) => res.json({ ok: true }));

  // ===== ORDEM IMPORTA! Específicas ANTES das genéricas =====
  app.use('/clients', clientsRouter);
  app.use('/providers', providersRouter);
  app.use('/error-codes', errorCodesRouter);

  // /incidents/stats deve vir ANTES de /incidents
  app.use('/incidents/stats', incidentsStatsRouter);

  // rotas filhas específicas (usa mergeParams: true)
  app.use('/incidents/:id/attempts', attemptsRouter);

  // rota genérica de /incidents por último
  app.use('/incidents', incidentsRouter);

  // 404 padrão
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  return app;
};
