import { StatusPembayaran, StatusPesanan } from '@/types';

const GUEST_RECENT_ORDERS_KEY = 'iqbal_laundry_recent_guest_orders';
const MAX_RECENT_ORDERS = 5;

export interface GuestRecentOrder {
  id_pesanan: string;
  no_telp: string;
  jenis_cucian: string;
  berat: number;
  total_harga: string;
  status_pesanan: StatusPesanan;
  status_pembayaran?: StatusPembayaran;
  updated_at: string;
}

function isValidRecentOrder(item: unknown): item is GuestRecentOrder {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Partial<GuestRecentOrder>;
  return (
    typeof candidate.id_pesanan === 'string' &&
    candidate.id_pesanan.length > 0 &&
    typeof candidate.no_telp === 'string' &&
    candidate.no_telp.length > 0 &&
    typeof candidate.jenis_cucian === 'string' &&
    typeof candidate.status_pesanan === 'string'
  );
}

export function readGuestRecentOrders(): GuestRecentOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecentOrder).slice(0, MAX_RECENT_ORDERS);
  } catch {
    return [];
  }
}

export function saveGuestRecentOrder(entry: GuestRecentOrder): GuestRecentOrder[] {
  const existing = readGuestRecentOrders();
  const next = [
    entry,
    ...existing.filter((item) => item.id_pesanan !== entry.id_pesanan),
  ].slice(0, MAX_RECENT_ORDERS);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GUEST_RECENT_ORDERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or restricted context errors
    }
  }
  return next;
}

export function removeGuestRecentOrder(idPesanan: string): GuestRecentOrder[] {
  const existing = readGuestRecentOrders();
  const next = existing.filter((item) => item.id_pesanan !== idPesanan);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GUEST_RECENT_ORDERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or restricted context errors
    }
  }
  return next;
}
