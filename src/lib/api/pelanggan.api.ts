import { apiFetch } from './client';
import { PelangganProfile, UpdatePelangganRequest } from '@/types';

export async function getPelangganMe() {
  return apiFetch<PelangganProfile>('/pelanggan/me', {
    method: 'GET',
  });
}

export async function updatePelangganMe(payload: UpdatePelangganRequest) {
  return apiFetch<{
    id_pelanggan: string;
    alamat: string | null;
    latitude: number | null;
    longitude: number | null;
  }>('/pelanggan/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
