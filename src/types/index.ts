export type BackendRole = 'admin' | 'kurir' | 'user';
export type Role = BackendRole | 'guest';

export type GuestView =
  | 'BERANDA'
  | 'PILIH_LAYANAN'
  | 'PESAN'
  | 'ALAMAT'
  | 'KONFIRMASI'
  | 'HASIL'
  | 'LACAK';

export type MemberTab = 'BERANDA' | 'PESAN' | 'RIWAYAT' | 'VOUCHER' | 'PROFIL';
export type KurirTab = 'JADWAL' | 'RUTE' | 'TUGAS' | 'PROFIL';
export type AdminTab = 'ORDER_MASUK' | 'LAYANAN' | 'ONGKIR' | 'LAPORAN';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export type StatusPesanan =
  | 'menunggu_penjemputan'
  | 'dijemput'
  | 'diterima'
  | 'diproses'
  | 'siap_diantar'
  | 'sedang_diantar'
  | 'selesai'
  | 'menunggu_pembayaran_batal'
  | 'dibatalkan';

export type StatusPembayaran =
  | 'pending'
  | 'settlement'
  | 'success'
  | 'cancel'
  | 'expired'
  | 'deny';

export type PaymentMethodChoice = 'midtrans_online' | 'cod';

export type PengeluaranKategori =
  | 'bensin_kurir'
  | 'tenaga_kurir'
  | 'bahan_laundry'
  | 'operasional';

export type KurirNextStatus = 'dijemput' | 'sedang_diantar' | 'selesai';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    pagination?: PaginationMeta;
  };
  error?: {
    code?: string;
    details?: Array<{
      field: string;
      message: string;
    }>;
  };
}

export interface AuthAccountData {
  id_pelanggan?: string;
  id_user: string;
  nama_lengkap?: string;
  no_telp?: string;
  email?: string;
  role?: BackendRole;
  is_active?: boolean;
  alamat?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface AuthUser {
  user_id: string;
  email: string;
  role: BackendRole;
  nama_lengkap?: string;
  no_telp?: string;
  is_active?: boolean;
  alamat?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  id_pelanggan?: string;
  data?: {
    account: AuthAccountData | null;
  };
}

export interface AuthLoginResponse {
  user_id: string;
  email: string;
  role: BackendRole;
  data?: {
    account: AuthAccountData | null;
  };
}

export interface PelangganProfile {
  id_pelanggan: string;
  nama_lengkap: string;
  email: string;
  no_telp: string;
  alamat: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface UpdatePelangganRequest {
  nama_lengkap?: string;
  no_telp?: string;
  alamat?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Layanan {
  id_layanan: string;
  jenis_layanan: string;
  tarif: string;
}

export interface CreateLayananRequest {
  jenis_layanan: string;
  tarif: number;
}

export interface UpdateLayananRequest {
  jenis_layanan?: string;
  tarif?: number;
}

export interface Voucher {
  id_voucher: string;
  kode: string;
  nilai_diskon: string;
  tanggal_mulai: string;
  tanggal_akhir: string;
}

export interface MidtransConfigResponse {
  client_key: string;
  is_production: boolean;
  snap_js_url: string;
}

export interface CreateSnapRequest {
  force_new?: boolean;
  enabled_payments?: string[];
}

export interface TransaksiInfo {
  id_transaksi: string;
  id_pesanan?: string;
  nominal: string;
  metode_pembayaran?: string | null;
  status_pembayaran: StatusPembayaran;
  midtrans_order_id?: string | null;
  snap_token?: string | null;
  snap_url?: string | null;
  waktu_bayar?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PesananItem {
  id_pesanan: string;
  jenis_cucian: string;
  status_pesanan: StatusPesanan;
  total_harga: string;
  created_at: string;
  nama_pelanggan?: string;
  no_telp?: string;
  alamat_jemput?: string;
  latitude?: number | null;
  longitude?: number | null;
  berat?: number;
  biaya_logistik?: string;
  id_kurir_jemput?: string | null;
  id_kurir_antar?: string | null;
  kurir_jemput?: {
    id_user: string;
    nama_lengkap: string;
    no_telp: string;
  } | null;
  kurir_antar?: {
    id_user: string;
    nama_lengkap: string;
    no_telp: string;
  } | null;
  status_pembayaran?: StatusPembayaran;
  transaksi?: TransaksiInfo | null;
  id_transaksi?: string;
  tanggal_selesai?: string | null;
}

export interface CreatePesananRequest {
  id_layanan: string;
  id_voucher?: string;
  jenis_cucian: string;
  berat_perkiraan: number;
  alamat_jemput: string;
  latitude?: number;
  longitude?: number;
  nama_pemesan?: string;
  no_telp?: string;
  metode_pembayaran: string;
}

export interface CreatePesananResponse {
  id_pesanan: string;
  status_pesanan: StatusPesanan;
  jenis_cucian: string;
  berat: number;
  biaya_logistik: string;
  total_harga: string;
  alamat_jemput: string;
  latitude?: number | null;
  longitude?: number | null;
  created_at: string;
  transaksi?: TransaksiInfo | null;
}

export interface TrackPesananRequest {
  id_pesanan: string;
  no_telp: string;
}

export interface RiwayatStatusItem {
  status: StatusPesanan;
  waktu: string | null;
  selesai: boolean;
}

export interface TrackPesananResponse {
  id_pesanan: string;
  status_pesanan: StatusPesanan;
  nama_pelanggan_disamarkan: string;
  no_telp_disamarkan: string;
  jenis_cucian: string;
  berat: number;
  total_harga: string;
  status_pembayaran: StatusPembayaran;
  riwayat_status: RiwayatStatusItem[];
}

export interface UpdatePesananStatusAdminRequest {
  status_pesanan: StatusPesanan;
  id_kurir_antar?: string;
  id_kurir_jemput?: string;
  berat?: number;
}

export interface UpdatePesananStatusAdminResponse {
  id_pesanan: string;
  status_pesanan: StatusPesanan;
  id_kurir_antar?: string | null;
  id_kurir_jemput?: string | null;
}

export interface KurirItem {
  id_user: string;
  nama_lengkap: string;
  email: string;
  no_telp: string;
  is_active: boolean;
}

export interface TugasKurir {
  id_pesanan: string;
  jenis_tugas: 'penjemputan' | 'pengantaran';
  status_pesanan: StatusPesanan;
  jenis_cucian: string;
  berat: number;
  total_harga: string;
  nama_pelanggan: string;
  no_telp: string;
  alamat: string;
  latitude?: number | null;
  longitude?: number | null;
  created_at: string;
}

export interface KonfirmasiKasirRequest {
  metode_pembayaran: 'tunai_counter' | 'cod';
  catatan?: string;
}

export interface KonfirmasiKasirResponse {
  id_transaksi: string;
  status_pembayaran: StatusPembayaran;
  waktu_bayar: string;
}

export interface PengeluaranItem {
  id_pengeluaran: string;
  kategori: PengeluaranKategori | string;
  deskripsi: string;
  nominal: string;
  tanggal: string;
}

export interface CreatePengeluaranRequest {
  kategori: PengeluaranKategori;
  deskripsi: string;
  nominal: number;
  tanggal: string;
}

export interface RingkasanLogistik {
  bulan: string;
  total_biaya_bensin: string;
  total_biaya_tenaga_kurir: string;
  total_biaya_logistik: string;
}

export interface LaporanKeuangan {
  periode_bulan: string;
  total_pemasukan: string;
  total_pengeluaran: string;
  laba_bersih: string;
  total_pesanan_selesai: number;
  tanggal_dibuat: string;
}
