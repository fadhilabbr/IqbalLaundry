import { apiFetch } from './client';
import { CreateLayananRequest, Layanan, UpdateLayananRequest } from '@/types';

export async function getLayananList() {
  return apiFetch<Layanan[]>('/layanan', {
    method: 'GET',
    skipAuthRefresh: true,
  });
}

export async function getLayananDetail(id: string) {
  return apiFetch<Layanan>(`/layanan/${encodeURIComponent(id)}`, {
    method: 'GET',
    skipAuthRefresh: true,
  });
}

export async function createLayanan(payload: CreateLayananRequest) {
  return apiFetch<Layanan>('/layanan', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateLayanan(id: string, payload: UpdateLayananRequest) {
  return apiFetch<Layanan>(`/layanan/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteLayanan(id: string) {
  return apiFetch<null>(`/layanan/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
