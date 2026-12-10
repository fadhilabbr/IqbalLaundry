import { AdminTab, GuestView, KurirTab, MemberTab } from '@/types';

const GUEST_VIEW_TO_PARAM: Record<GuestView, string> = {
  BERANDA: 'beranda',
  PILIH_LAYANAN: 'layanan',
  PESAN: 'pesan',
  ALAMAT: 'alamat',
  KONFIRMASI: 'konfirmasi',
  HASIL: 'hasil',
  LACAK: 'lacak',
};

const PARAM_TO_GUEST_VIEW: Record<string, GuestView> = {
  beranda: 'BERANDA',
  layanan: 'PILIH_LAYANAN',
  pesan: 'PESAN',
  alamat: 'ALAMAT',
  konfirmasi: 'KONFIRMASI',
  hasil: 'HASIL',
  lacak: 'LACAK',
};

const MEMBER_TAB_TO_PARAM: Record<MemberTab, string> = {
  BERANDA: 'beranda',
  PESAN: 'pesan',
  RIWAYAT: 'riwayat',
  VOUCHER: 'voucher',
  PROFIL: 'profil',
};

const PARAM_TO_MEMBER_TAB: Record<string, MemberTab> = {
  beranda: 'BERANDA',
  pesan: 'PESAN',
  riwayat: 'RIWAYAT',
  voucher: 'VOUCHER',
  profil: 'PROFIL',
};

const KURIR_TAB_TO_PARAM: Record<KurirTab, string> = {
  JADWAL: 'jadwal',
  RUTE: 'rute',
  TUGAS: 'tugas',
  PROFIL: 'profil',
};

const PARAM_TO_KURIR_TAB: Record<string, KurirTab> = {
  jadwal: 'JADWAL',
  rute: 'RUTE',
  tugas: 'TUGAS',
  profil: 'PROFIL',
};

const ADMIN_TAB_TO_PARAM: Record<AdminTab, string> = {
  ORDER_MASUK: 'order',
  LAYANAN: 'layanan',
  ONGKIR: 'ongkir',
  LAPORAN: 'laporan',
};

const PARAM_TO_ADMIN_TAB: Record<string, AdminTab> = {
  order: 'ORDER_MASUK',
  layanan: 'LAYANAN',
  ongkir: 'ONGKIR',
  laporan: 'LAPORAN',
};

export function guestViewToParam(view: GuestView): string {
  return GUEST_VIEW_TO_PARAM[view];
}

export function parseGuestViewParam(
  raw: string | null,
  options?: { allowHasil?: boolean }
): GuestView {
  if (!raw) return 'BERANDA';
  const mapped = PARAM_TO_GUEST_VIEW[raw.toLowerCase()];
  if (!mapped) return 'BERANDA';
  if (mapped === 'HASIL' && !options?.allowHasil) {
    return 'BERANDA';
  }
  return mapped;
}

export function memberTabToParam(tab: MemberTab): string {
  return MEMBER_TAB_TO_PARAM[tab];
}

export function parseMemberTabParam(raw: string | null): MemberTab {
  if (!raw) return 'BERANDA';
  return PARAM_TO_MEMBER_TAB[raw.toLowerCase()] ?? 'BERANDA';
}

export function kurirTabToParam(tab: KurirTab): string {
  return KURIR_TAB_TO_PARAM[tab];
}

export function parseKurirTabParam(raw: string | null): KurirTab {
  if (!raw) return 'JADWAL';
  return PARAM_TO_KURIR_TAB[raw.toLowerCase()] ?? 'JADWAL';
}

export function adminTabToParam(tab: AdminTab): string {
  return ADMIN_TAB_TO_PARAM[tab];
}

export function parseAdminTabParam(raw: string | null): AdminTab {
  if (!raw) return 'ORDER_MASUK';
  return PARAM_TO_ADMIN_TAB[raw.toLowerCase()] ?? 'ORDER_MASUK';
}

export function syncQueryParam(
  key: string,
  value: string,
  mode: 'push' | 'replace' = 'push'
): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.get(key) === value) return;
  url.searchParams.set(key, value);
  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  if (mode === 'replace') {
    window.history.replaceState(window.history.state, '', nextUrl);
  } else {
    window.history.pushState(window.history.state, '', nextUrl);
  }
}
