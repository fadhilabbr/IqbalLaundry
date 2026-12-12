import { apiFetch, buildQueryString } from './client';
import {
  CreatePesananRequest,
  CreatePesananResponse,
  PesananItem,
  TrackPesananRequest,
  TrackPesananResponse,
  UpdatePesananStatusAdminRequest,
  UpdatePesananStatusAdminResponse,
} from '@/types';

export async function createPesanan(payload: CreatePesananRequest) {
  return apiFetch<CreatePesananResponse>('/pesanan', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function trackGuestPesanan(payload: TrackPesananRequest) {
  return apiFetch<TrackPesananResponse>('/pesanan/lacak', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  });
}

export async function getPesananList(params?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  const qs = buildQueryString({
    page: params?.page ?? 1,
    limit: params?.limit ?? 20,
    status: params?.status && params.status !== 'ALL' ? params.status : undefined,
  });
  return apiFetch<PesananItem[]>(`/pesanan${qs}`, {
    method: 'GET',
  });
}

export async function getPesananById(idPesanan: string) {
  return apiFetch<PesananItem>(`/pesanan/${encodeURIComponent(idPesanan)}`, {
    method: 'GET',
  });
}

export async function updatePesananStatusAdmin(
  idPesanan: string,
  payload: UpdatePesananStatusAdminRequest
) {
  return apiFetch<UpdatePesananStatusAdminResponse>(
    `/pesanan/${encodeURIComponent(idPesanan)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}
