import { apiFetch } from './client';
import {
  CreateSnapRequest,
  KonfirmasiKasirRequest,
  KonfirmasiKasirResponse,
  MidtransConfigResponse,
  TransaksiInfo,
} from '@/types';

export async function getMidtransConfig() {
  return apiFetch<MidtransConfigResponse>('/transaksi/midtrans/config', {
    method: 'GET',
    skipAuthRefresh: true,
  });
}

export async function createSnapByPesananId(
  idPesanan: string,
  payload?: CreateSnapRequest,
  options?: { skipAuthRefresh?: boolean }
) {
  return apiFetch<TransaksiInfo>(
    `/transaksi/pesanan/${encodeURIComponent(idPesanan)}/snap`,
    {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
      skipAuthRefresh: options?.skipAuthRefresh,
    }
  );
}

export async function createSnapByTransaksiId(
  idTransaksi: string,
  payload?: CreateSnapRequest
) {
  return apiFetch<TransaksiInfo>(
    `/transaksi/${encodeURIComponent(idTransaksi)}/snap`,
    {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    }
  );
}

export async function syncMidtransStatus(idTransaksi: string) {
  return apiFetch<TransaksiInfo>(
    `/transaksi/${encodeURIComponent(idTransaksi)}/sync`,
    {
      method: 'POST',
    }
  );
}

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
