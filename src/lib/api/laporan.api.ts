import { apiFetch, buildQueryString } from './client';
import { LaporanKeuangan } from '@/types';

export async function getLaporanKeuangan(bulan: string) {
  const qs = buildQueryString({ bulan });
  return apiFetch<LaporanKeuangan>(`/laporan/keuangan${qs}`, {
    method: 'GET',
  });
}
