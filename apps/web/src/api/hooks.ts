import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type {
  BoardMember,
  Client,
  DashboardSummary,
  Paginated,
  Professional,
  Therapy,
  TherapySession,
} from '@fundacion/shared';
import { api } from './client';

/** Una clave por recurso: facilita invalidar cuando se agreguen mutaciones. */
export const keys = {
  dashboard: ['dashboard'] as const,
  board: ['board-members'] as const,
  therapies: ['therapies'] as const,
  professionals: (f: ListFilters) => ['professionals', f] as const,
  professional: (id: string) => ['professionals', id] as const,
  session: (id: string) => ['sessions', id] as const,
  clients: (f: ListFilters) => ['clients', f] as const,
  client: (id: string) => ['clients', id] as const,
};

export interface ListFilters { q: string; therapy: string; page: number }

const qs = ({ q, therapy, page }: ListFilters, pageSize: number) => {
  const p = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (q) p.set('q', q);
  if (therapy) p.set('therapy', therapy);
  return `?${p}`;
};

export const PROFESSIONALS_PAGE_SIZE = 24;
export const CLIENTS_PAGE_SIZE = 25;

export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: () => api<DashboardSummary>('/dashboard') });

export const useBoard = () =>
  useQuery({ queryKey: keys.board, queryFn: () => api<BoardMember[]>('/board-members') });

export const useTherapies = () =>
  useQuery({ queryKey: keys.therapies, queryFn: () => api<Therapy[]>('/therapies'), staleTime: 5 * 60_000 });

export const useProfessionals = (f: ListFilters) =>
  useQuery({
    queryKey: keys.professionals(f),
    queryFn: () => api<Paginated<Professional>>(`/professionals${qs(f, PROFESSIONALS_PAGE_SIZE)}`),
    placeholderData: keepPreviousData,
  });

export const useProfessional = (id: string) =>
  useQuery({ queryKey: keys.professional(id), queryFn: () => api<Professional>(`/professionals/${id}`) });

export const useSession = (id: string) =>
  useQuery({ queryKey: keys.session(id), queryFn: () => api<TherapySession>(`/sessions/${id}`) });

export const useClients = (f: ListFilters) =>
  useQuery({
    queryKey: keys.clients(f),
    queryFn: () => api<Paginated<Client>>(`/clients${qs(f, CLIENTS_PAGE_SIZE)}`),
    placeholderData: keepPreviousData,
  });

export const useClient = (id: string) =>
  useQuery({ queryKey: keys.client(id), queryFn: () => api<Client>(`/clients/${id}`) });
