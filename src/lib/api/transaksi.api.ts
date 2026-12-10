import { apiFetch } from './client';
import {
  KonfirmasiKasirRequest,
  KonfirmasiKasirResponse,
  TransaksiInfo,
} from '@/types';

export async function getTransaksiByPesananId(idPesanan: string) {
  return apiFetch<TransaksiInfo>(
    `/transaksi/pesanan/${encodeURIComponent(idPesanan)}`,
    {
      method: 'GET',
    }
  );
}

export async function confirmCashierPayment(
  idTransaksi: string,
  payload: KonfirmasiKasirRequest
) {
  return apiFetch<KonfirmasiKasirResponse>(
    `/transaksi/${encodeURIComponent(idTransaksi)}/konfirmasi-kasir`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}
