import {
  PengeluaranKategori,
  StatusPembayaran,
  StatusPesanan,
} from '@/types';

export interface StatusMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export const ORDER_STATUS_META: Record<StatusPesanan, StatusMeta> = {
  menunggu_penjemputan: {
    label: 'Menunggu Penjemputan',
    shortLabel: 'Menunggu Jemput',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  dijemput: {
    label: 'Dijemput Kurir',
    shortLabel: 'Dijemput',
    badgeClass: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  diterima: {
    label: 'Diterima di Outlet',
    shortLabel: 'Diterima',
    badgeClass: 'bg-[#eef4ff] text-[#1d56d8] border border-[#c7dafc]',
  },
  diproses: {
    label: 'Sedang Diproses',
    shortLabel: 'Diproses',
    badgeClass: 'bg-cyan-50 text-cyan-800 border border-cyan-200',
  },
  siap_diantar: {
    label: 'Siap Diantar',
    shortLabel: 'Siap Diantar',
    badgeClass: 'bg-teal-50 text-teal-800 border border-teal-200',
  },
  sedang_diantar: {
    label: 'Sedang Diantar',
    shortLabel: 'Diantar',
    badgeClass: 'bg-[#eef4ff] text-[#1646b8] border border-[#1d56d8]/30',
  },
  selesai: {
    label: 'Selesai',
    shortLabel: 'Selesai',
    badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  },
  menunggu_pembayaran_batal: {
    label: 'Menunggu Pembayaran (Batal)',
    shortLabel: 'Bayar Batal',
    badgeClass: 'bg-orange-50 text-orange-800 border border-orange-200',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    shortLabel: 'Dibatalkan',
    badgeClass: 'bg-red-50 text-red-800 border border-red-200',
  },
};

export const PAYMENT_STATUS_META: Record<StatusPembayaran, StatusMeta> = {
  pending: {
    label: 'Menunggu Pembayaran',
    shortLabel: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  settlement: {
    label: 'Lunas (Terverifikasi)',
    shortLabel: 'Lunas',
    badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  },
  success: {
    label: 'Pembayaran Berhasil',
    shortLabel: 'Sukses',
    badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  },
  cancel: {
    label: 'Dibatalkan',
    shortLabel: 'Batal',
    badgeClass: 'bg-red-50 text-red-800 border border-red-200',
  },
  expired: {
    label: 'Kedaluwarsa',
    shortLabel: 'Kedaluwarsa',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-300',
  },
  deny: {
    label: 'Ditolak',
    shortLabel: 'Ditolak',
    badgeClass: 'bg-red-50 text-red-800 border border-red-200',
  },
};

export const PENGELUARAN_KATEGORI_META: Record<
  PengeluaranKategori,
  { label: string; badgeClass: string }
> = {
  bensin_kurir: {
    label: 'Bensin Kurir',
    badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  tenaga_kurir: {
    label: 'Tenaga / Upah Kurir',
    badgeClass: 'bg-[#eef4ff] text-[#1d56d8] border border-[#c7dafc]',
  },
  bahan_laundry: {
    label: 'Bahan Laundry',
    badgeClass: 'bg-teal-50 text-teal-800 border border-teal-200',
  },
  operasional: {
    label: 'Operasional Outlet',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
  },
};

export const ADMIN_STATUS_OPTIONS: StatusPesanan[] = [
  'menunggu_penjemputan',
  'dijemput',
  'diterima',
  'diproses',
  'siap_diantar',
  'sedang_diantar',
  'selesai',
  'menunggu_pembayaran_batal',
  'dibatalkan',
];

export const ORDER_FILTER_STATUSES: StatusPesanan[] = [
  'menunggu_penjemputan',
  'dijemput',
  'diterima',
  'diproses',
  'siap_diantar',
  'sedang_diantar',
  'selesai',
  'menunggu_pembayaran_batal',
  'dibatalkan',
];

export function getOrderStatusMeta(status: string): StatusMeta {
  if (status in ORDER_STATUS_META) {
    return ORDER_STATUS_META[status as StatusPesanan];
  }
  return {
    label: status.replace(/_/g, ' '),
    shortLabel: status.replace(/_/g, ' '),
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
  };
}

export function getPaymentStatusMeta(status: string): StatusMeta {
  if (status in PAYMENT_STATUS_META) {
    return PAYMENT_STATUS_META[status as StatusPembayaran];
  }
  return {
    label: status.replace(/_/g, ' '),
    shortLabel: status.replace(/_/g, ' '),
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
  };
}

export function isPaymentSettled(status?: string | null): boolean {
  return status === 'settlement' || status === 'success';
}

export function isPaymentRetryable(status?: string | null): boolean {
  return status === 'cancel' || status === 'expired' || status === 'deny';
}

export function isCashPaymentMethod(method?: string | null): boolean {
  if (!method) return false;
  const normalized = method.trim().toLowerCase();
  return (
    normalized === 'tunai' ||
    normalized === 'cash' ||
    normalized === 'tunai_counter' ||
    normalized === 'cod' ||
    normalized === 'tunai_cod'
  );
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  midtrans_online: 'Midtrans Online',
  qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank_transfer: 'Transfer Bank (VA)',
  echannel: 'Mandiri Bill',
  cstore: 'Minimarket (Alfamart/Indomaret)',
  credit_card: 'Kartu Kredit / Debit',
  cod: 'Tunai / COD',
  tunai_cod: 'Tunai / COD',
  tunai_counter: 'Tunai Kasir Outlet',
  tunai: 'Tunai',
  cash: 'Tunai',
};

export function getPaymentMethodLabel(method?: string | null): string {
  if (!method) return 'Belum dipilih';
  const normalized = method.trim().toLowerCase();
  if (normalized in PAYMENT_METHOD_LABELS) {
    return PAYMENT_METHOD_LABELS[normalized];
  }
  return method.replace(/_/g, ' ');
}
