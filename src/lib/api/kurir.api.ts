import { apiFetch, buildQueryString } from './client';
import { KurirItem, KurirNextStatus, TugasKurir } from '@/types';

export async function getKurirList(active?: boolean) {
  const qs = buildQueryString(active !== undefined ? { active } : {});
  return apiFetch<KurirItem[]>(`/kurir${qs}`, {
    method: 'GET',
  });
}

export async function getKurirTugasHariIni() {
  return apiFetch<TugasKurir[]>('/kurir/tugas', {
    method: 'GET',
  });
}

export async function updateKurirStatusAktif(isActive: boolean) {
  return apiFetch<null>('/kurir/status-aktif', {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  });
}

export async function updateKurirPesananStatus(
  idPesanan: string,
  payload: {
    status_pesanan: KurirNextStatus;
    catatan?: string;
    foto?: File | null;
  }
) {
  const formData = new FormData();
  formData.append('status_pesanan', payload.status_pesanan);
  if (payload.catatan && payload.catatan.trim()) {
    formData.append('catatan', payload.catatan.trim());
  }
  if (payload.foto) {
    formData.append('foto', payload.foto);
  }

  return apiFetch<null>(`/kurir/pesanan/${encodeURIComponent(idPesanan)}/status`, {
    method: 'PATCH',
    body: formData,
  });
}
