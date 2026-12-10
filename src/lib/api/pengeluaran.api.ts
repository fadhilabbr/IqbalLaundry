import { apiFetch, buildQueryString } from './client';
import {
  CreatePengeluaranRequest,
  PengeluaranItem,
  RingkasanLogistik,
} from '@/types';

export async function createPengeluaran(payload: CreatePengeluaranRequest) {
  return apiFetch<PengeluaranItem>('/pengeluaran', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getPengeluaranList(params?: {
  start_date?: string;
  end_date?: string;
  kategori?: string;
  page?: number;
  limit?: number;
}) {
  const qs = buildQueryString({
    start_date: params?.start_date,
    end_date: params?.end_date,
    kategori: params?.kategori && params.kategori !== 'ALL' ? params.kategori : undefined,
    page: params?.page ?? 1,
    limit: params?.limit ?? 10,
  });
  return apiFetch<PengeluaranItem[]>(`/pengeluaran${qs}`, {
    method: 'GET',
  });
}

export async function getRingkasanLogistik(bulan: string) {
  const qs = buildQueryString({ bulan });
  return apiFetch<RingkasanLogistik>(`/pengeluaran/ringkasan-logistik${qs}`, {
    method: 'GET',
  });
}
