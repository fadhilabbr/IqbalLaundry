import { OUTLET_INFO } from './outlet';

export function parseDecimal(value: string | number | null | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') {
    return 0;
  }
  const normalized = value.trim();
  if (!normalized) return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatRupiah(value: string | number | null | undefined): string {
  const num = parseDecimal(value);
  return 'Rp' + Math.round(num).toLocaleString('id-ID');
}

export function formatDateTimeID(iso?: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateID(iso?: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTimeID(iso?: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getCurrentMonthParam(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getCurrentDateInputValue(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatMapQuery(
  lat?: number | null,
  lng?: number | null,
  address?: string | null
): string | null {
  if (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  ) {
    return `${lat},${lng}`;
  }
  const cleanAddress = address?.trim();
  if (cleanAddress) {
    return cleanAddress;
  }
  return null;
}

export function buildGoogleMapsDirectionsUrl(
  lat?: number | null,
  lng?: number | null,
  address?: string | null
): string {
  const destination = formatMapQuery(lat, lng, address) || OUTLET_INFO.fullAddress;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function buildGoogleMapsEmbedUrl(
  lat?: number | null,
  lng?: number | null,
  address?: string | null
): string {
  const query = formatMapQuery(lat, lng, address) || OUTLET_INFO.fullAddress;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
}

export function formatShortId(id: string | null | undefined, length = 8): string {
  if (!id) return '-';
  const clean = id.trim();
  if (clean.length <= length) return clean;
  return `${clean.slice(0, length)}…`;
}

export function buildWhatsAppUrl(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
    ? digits
    : `62${digits}`;
  return `https://wa.me/${normalized}`;
}
