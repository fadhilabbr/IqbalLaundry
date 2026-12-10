import { z } from 'zod';

const optionalFiniteCoordinate = (min: number, max: number, label: string) =>
  z
    .union([z.number(), z.nan(), z.undefined()])
    .transform((val) => (typeof val === 'number' && Number.isFinite(val) ? val : undefined))
    .refine(
      (val) => val === undefined || (val >= min && val <= max),
      `${label} harus di antara ${min} dan ${max}`
    );

export const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  nama_lengkap: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter'),
  email: z.string().trim().email('Format email tidak valid'),
  no_telp: z
    .string()
    .trim()
    .regex(/^08\d{8,13}$/, 'Nomor WhatsApp harus diawali 08 dan terdiri dari 10–15 digit'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const orderDetailsSchema = z.object({
  nama_pemesan: z.string().trim().min(3, 'Nama pemesan minimal 3 karakter'),
  no_telp: z
    .string()
    .trim()
    .regex(/^08\d{8,13}$/, 'Format nomor WhatsApp tidak valid (contoh: 081234567890)'),
  jenis_cucian: z
    .string()
    .trim()
    .min(2, 'Jenis cucian minimal 2 karakter')
    .max(150, 'Jenis cucian maksimal 150 karakter'),
  berat_perkiraan: z
    .number()
    .refine((v) => !Number.isNaN(v), 'Perkiraan berat wajib diisi')
    .min(0.5, 'Perkiraan berat minimal 0.5 kg'),
});

export type OrderDetailsFormValues = z.infer<typeof orderDetailsSchema>;

export const orderAddressSchema = z.object({
  alamat_jemput: z.string().trim().min(8, 'Alamat penjemputan minimal 8 karakter'),
  latitude: optionalFiniteCoordinate(-90, 90, 'Latitude'),
  longitude: optionalFiniteCoordinate(-180, 180, 'Longitude'),
});

export type OrderAddressFormValues = z.infer<typeof orderAddressSchema>;

export const guestTrackSchema = z.object({
  id_pesanan: z.string().trim().min(3, 'ID pesanan wajib diisi'),
  no_telp: z
    .string()
    .trim()
    .regex(/^08\d{8,13}$/, 'Nomor WhatsApp harus diawali 08 dan terdiri dari 10–15 digit'),
});

export type GuestTrackFormValues = z.infer<typeof guestTrackSchema>;

export const adminServiceSchema = z.object({
  jenis_layanan: z
    .string()
    .trim()
    .min(2, 'Nama layanan minimal 2 karakter')
    .max(150, 'Nama layanan maksimal 150 karakter'),
  tarif: z
    .number()
    .refine((v) => !Number.isNaN(v), 'Tarif wajib diisi')
    .min(1000, 'Tarif minimal Rp1.000'),
});

export type AdminServiceFormValues = z.infer<typeof adminServiceSchema>;

export const pelangganProfileSchema = z.object({
  nama_lengkap: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter'),
  no_telp: z
    .string()
    .trim()
    .regex(/^08\d{8,13}$/, 'Nomor WhatsApp harus diawali 08 dan terdiri dari 10–15 digit'),
  alamat: z.string().trim().min(8, 'Alamat minimal 8 karakter'),
  latitude: optionalFiniteCoordinate(-90, 90, 'Latitude'),
  longitude: optionalFiniteCoordinate(-180, 180, 'Longitude'),
});

export type PelangganProfileFormValues = z.infer<typeof pelangganProfileSchema>;

export const pengeluaranSchema = z.object({
  kategori: z.enum(['bensin_kurir', 'tenaga_kurir', 'bahan_laundry', 'operasional']),
  deskripsi: z
    .string()
    .trim()
    .min(3, 'Deskripsi minimal 3 karakter')
    .max(300, 'Deskripsi maksimal 300 karakter'),
  nominal: z
    .number()
    .refine((v) => !Number.isNaN(v), 'Nominal wajib diisi')
    .min(1000, 'Nominal minimal Rp1.000'),
  tanggal: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal tidak valid (YYYY-MM-DD)'),
});

export type PengeluaranFormValues = z.infer<typeof pengeluaranSchema>;

export const kurirStatusUpdateSchema = z.object({
  status_pesanan: z.enum(['dijemput', 'sedang_diantar', 'selesai']),
  catatan: z.string().max(500, 'Catatan maksimal 500 karakter').optional(),
});

export type KurirStatusUpdateFormValues = z.infer<typeof kurirStatusUpdateSchema>;

const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const MAX_FOTO_SIZE_BYTES = 5 * 1024 * 1024;

export function validateBuktiFoto(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = !file.type || ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasValidExt || !hasValidMime) {
    return 'Format file harus berupa .jpg, .jpeg, .png, atau .webp';
  }
  if (file.size > MAX_FOTO_SIZE_BYTES) {
    return 'Ukuran file maksimal 5 MB';
  }
  return null;
}
