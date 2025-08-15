/** Tipos compartilhados com o backend (enums/entidades relevantes) */
export type IncidentStatus =
  | 'OPEN'
  | 'IN_ANALYSIS'
  | 'WAITING_THIRD_PARTY'
  | 'WAITING_CLIENT'
  | 'RESOLVED'
  | 'CANCELLED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type Source = 'MANUAL' | 'INTEGRATION' | 'IMPORT';

export interface Provider {
  id: string;
  name: string;
  slug: string;
}

export interface Client {
  id: string;
  externalId: string;
  name: string;
  contactEmail?: string | null;
}

export interface ErrorCode {
  id: string;
  code: string;
  description?: string | null;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  clientId: string;
  status: IncidentStatus;
  priority: Priority;
  source: Source;
  openedAt: string;

  // Relacionamentos opcionais
  provider?: Provider | null;
  client?: Client | null;
  errorCode?: ErrorCode | null;
}

export interface StatsResponse {
  total: number;
  porStatus: Record<string, number>;
  porPrioridade: Record<string, number>;
}
