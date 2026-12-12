'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleNotch,
  ClockCounterClockwise,
  Copy,
  CreditCard,
  Crosshair,
  Info,
  MapPin,
  Plus,
  Receipt,
  SignOut,
  Ticket,
  UserCircle,
  WarningCircle,
} from '@phosphor-icons/react';
import PelangganTamuFlow from '@/components/pelanggan/PelangganTamuFlow';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/lib/api/client';
import { getPelangganMe, updatePelangganMe } from '@/lib/api/pelanggan.api';
import { getPesananList } from '@/lib/api/pesanan.api';
import {
  createSnapByTransaksiId,
  getTransaksiByPesananId,
  syncMidtransStatus,
} from '@/lib/api/transaksi.api';
import { getVouchers } from '@/lib/api/voucher.api';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  formatDateID,
  formatDateTimeID,
  formatRupiah,
  formatShortId,
} from '@/lib/format';
import { loadMidtransSnapScript, openMidtransSnap } from '@/lib/midtrans';
import { OUTLET_INFO } from '@/lib/outlet';
import {
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  isCashPaymentMethod,
  isPaymentRetryable,
  isPaymentSettled,
  ORDER_FILTER_STATUSES,
} from '@/lib/status';
import {
  pelangganProfileSchema,
  PelangganProfileFormValues,
} from '@/lib/validations';
import {
  PaginationMeta,
  PelangganProfile,
  PesananItem,
  TransaksiInfo,
  Voucher,
} from '@/types';

function OrderStatusBadge({
  status,
  short = false,
}: {
  status: string;
  short?: boolean;
}) {
  const meta = getOrderStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${meta.badgeClass}`}
    >
      {short ? meta.shortLabel : meta.label}
    </span>
  );
}

export default function MemberPortal() {
  'use no memo';

  const {
    memberTab,
    setMemberTab,
    setPreselectedVoucherId,
    currentUser,
    setCurrentUser,
    isLoggingOut,
    logout,
    showToast,
  } = useApp();

  const [profile, setProfile] = useState<PelangganProfile | null>(null);
  const [overviewOrders, setOverviewOrders] = useState<PesananItem[]>([]);
  const [overviewTotal, setOverviewTotal] = useState<number>(0);
  const [orders, setOrders] = useState<PesananItem[]>([]);
  const [ordersPagination, setOrdersPagination] = useState<PaginationMeta | null>(null);
  const [ordersPage, setOrdersPage] = useState<number>(1);
  const [ordersStatusFilter, setOrdersStatusFilter] = useState<string>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<PesananItem | null>(null);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);

  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(true);
  const [isLoadingOrders, setIsLoadingOrders] = useState<boolean>(true);
  const [isLoadingVouchers, setIsLoadingVouchers] = useState<boolean>(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showMobileDetail, setShowMobileDetail] = useState<boolean>(false);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [trxByOrderId, setTrxByOrderId] = useState<Record<string, TransaksiInfo>>({});
  const [loadingTrxOrderId, setLoadingTrxOrderId] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const profileForm = useForm<PelangganProfileFormValues>({
    resolver: zodResolver(pelangganProfileSchema),
    defaultValues: {
      nama_lengkap: '',
      no_telp: '',
      alamat: '',
      latitude: undefined,
      longitude: undefined,
    },
  });

  const watchedAlamat = useWatch({ control: profileForm.control, name: 'alamat' });
  const watchedLat = useWatch({ control: profileForm.control, name: 'latitude' });
  const watchedLng = useWatch({ control: profileForm.control, name: 'longitude' });
  const { errors: profileErrors } = profileForm.formState;

  const loadOverviewOrders = useCallback(async () => {
    try {
      const res = await getPesananList({ page: 1, limit: 20, status: 'ALL' });
      const list = Array.isArray(res.data) ? res.data : [];
      setOverviewOrders(list);
      setOverviewTotal(res.meta?.pagination?.total ?? list.length);
    } catch {
      // Non-blocking fallback; loadOrders surfaces API errors
    }
  }, []);

  const loadProfileAndVouchers = useCallback(async () => {
    setIsLoadingProfile(true);
    setIsLoadingVouchers(true);
    setDataError(null);

    const [profileRes, voucherRes] = await Promise.allSettled([
      getPelangganMe(),
      getVouchers(),
    ]);

    if (profileRes.status === 'fulfilled' && profileRes.value.data) {
      const p = profileRes.value.data;
      setProfile(p);
      profileForm.reset({
        nama_lengkap: p.nama_lengkap,
        no_telp: p.no_telp,
        alamat: p.alamat || '',
        latitude: p.latitude ?? undefined,
        longitude: p.longitude ?? undefined,
      });
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              id_pelanggan: p.id_pelanggan,
              nama_lengkap: p.nama_lengkap,
              email: p.email,
              no_telp: p.no_telp,
              alamat: p.alamat,
              latitude: p.latitude,
              longitude: p.longitude,
            }
          : prev
      );
    } else if (profileRes.status === 'rejected') {
      const err = profileRes.reason;
      setDataError(err instanceof ApiError ? err.message : 'Gagal memuat profil member.');
    }
    setIsLoadingProfile(false);

    if (voucherRes.status === 'fulfilled') {
      setVouchers(Array.isArray(voucherRes.value.data) ? voucherRes.value.data : []);
    }
    setIsLoadingVouchers(false);
  }, [profileForm, setCurrentUser]);

  const loadOrders = useCallback(async (page: number, status: string) => {
    setIsLoadingOrders(true);
    try {
      const res = await getPesananList({
        page,
        limit: 10,
        status,
      });
      const list = Array.isArray(res.data) ? res.data : [];
      setOrders(list);
      setOrdersPagination(res.meta?.pagination ?? null);
      setSelectedOrder((prev) => {
        if (prev && list.some((o) => o.id_pesanan === prev.id_pesanan)) {
          return list.find((o) => o.id_pesanan === prev.id_pesanan) || list[0] || null;
        }
        return list[0] || null;
      });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat riwayat pesanan.';
      setDataError(msg);
    } finally {
      setIsLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void loadProfileAndVouchers();
      void loadOverviewOrders();
    });
    return () => {
      cancelled = true;
    };
  }, [loadProfileAndVouchers, loadOverviewOrders]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void loadOrders(ordersPage, ordersStatusFilter);
    });
    return () => {
      cancelled = true;
    };
  }, [loadOrders, ordersPage, ordersStatusFilter]);

  useEffect(() => {
    void loadMidtransSnapScript();
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const orderId = selectedOrder?.id_pesanan;
    if (!orderId || trxByOrderId[orderId]) return;
    let cancelled = false;

    Promise.resolve().then(async () => {
      if (cancelled) return;
      setLoadingTrxOrderId(orderId);
      try {
        const res = await getTransaksiByPesananId(orderId);
        if (!cancelled && res.data) {
          setTrxByOrderId((prev) => ({ ...prev, [orderId]: res.data }));
        }
      } catch {
        // Non-blocking: order may not have a transaction record yet
      } finally {
        if (!cancelled) {
          setLoadingTrxOrderId((curr) => (curr === orderId ? null : curr));
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedOrder?.id_pesanan, trxByOrderId]);

  const handleLogout = () => {
    if (isLoggingOut) return;
    void logout();
  };

  const handleStartOrder = () => {
    setMemberTab('PESAN');
  };

  const handleOpenOrderDetail = (ord: PesananItem, fromBeranda = false) => {
    setSelectedOrder(ord);
    setShowMobileDetail(true);
    if (fromBeranda) {
      setMemberTab('RIWAYAT');
    }
  };

  const handleCopyText = (text: string, key: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    showToast(`${label} ${text} disalin ke clipboard.`, 'success');
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDetectLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Browser tidak mendukung akses lokasi GPS.', 'error');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        profileForm.setValue('latitude', lat, { shouldValidate: true });
        profileForm.setValue('longitude', lng, { shouldValidate: true });
        setIsLocating(false);
        showToast(`Koordinat GPS terdeteksi (${lat}, ${lng}).`, 'success');
      },
      () => {
        setIsLocating(false);
        showToast('Gagal mengakses lokasi GPS. Silakan isi alamat manual.', 'info');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveProfile = async (data: PelangganProfileFormValues) => {
    if (isSavingProfile) return;
    setIsSavingProfile(true);
    try {
      const res = await updatePelangganMe({
        nama_lengkap: data.nama_lengkap.trim(),
        no_telp: data.no_telp.trim(),
        alamat: data.alamat.trim(),
        ...(typeof data.latitude === 'number' && Number.isFinite(data.latitude)
          ? { latitude: data.latitude }
          : {}),
        ...(typeof data.longitude === 'number' && Number.isFinite(data.longitude)
          ? { longitude: data.longitude }
          : {}),
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              nama_lengkap: data.nama_lengkap.trim(),
              no_telp: data.no_telp.trim(),
              alamat: res.data.alamat ?? data.alamat.trim(),
              latitude: res.data.latitude ?? data.latitude ?? null,
              longitude: res.data.longitude ?? data.longitude ?? null,
            }
          : prev
      );
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              nama_lengkap: data.nama_lengkap.trim(),
              no_telp: data.no_telp.trim(),
              alamat: res.data.alamat ?? data.alamat.trim(),
              latitude: res.data.latitude ?? data.latitude ?? null,
              longitude: res.data.longitude ?? data.longitude ?? null,
            }
          : prev
      );
      showToast(res.message || 'Profil & alamat berhasil diperbarui.', 'success');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memperbarui profil member.';
      showToast(msg, 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const onProfileInvalid = () => {
    showToast('Mohon periksa kembali data profil dan koordinat Anda.', 'error');
  };

  const handleSyncMemberPayment = async (
    trx: TransaksiInfo,
    orderId: string,
    silent = false
  ) => {
    if (syncingOrderId === orderId) return;
    setSyncingOrderId(orderId);
    try {
      let latestTrx: TransaksiInfo | null = null;
      if (!isCashPaymentMethod(trx.metode_pembayaran)) {
        try {
          const syncRes = await syncMidtransStatus(trx.id_transaksi);
          latestTrx = syncRes.data ?? null;
        } catch (syncErr) {
          if (!(syncErr instanceof ApiError) || syncErr.status !== 502) {
            throw syncErr;
          }
        }
      }

      if (!latestTrx) {
        const trxRes = await getTransaksiByPesananId(orderId);
        latestTrx = trxRes.data ?? null;
      }

      if (latestTrx) {
        setTrxByOrderId((prev) => ({ ...prev, [orderId]: latestTrx as TransaksiInfo }));
        if (isPaymentSettled(latestTrx.status_pembayaran)) {
          showToast('Pembayaran sudah terverifikasi lunas.', 'success');
        } else if (!silent) {
          showToast(
            `Status pembayaran: ${getPaymentStatusMeta(latestTrx.status_pembayaran).label}.`,
            'info'
          );
        }
      }

      void loadOrders(ordersPage, ordersStatusFilter);
      void loadOverviewOrders();
    } catch (err) {
      if (!silent) {
        const msg =
          err instanceof ApiError ? err.message : 'Gagal menyinkronkan status pembayaran.';
        showToast(msg, 'error');
      }
    } finally {
      setSyncingOrderId((curr) => (curr === orderId ? null : curr));
    }
  };

  const handlePayMemberOrder = async (ord: PesananItem, forceNew = false) => {
    if (payingOrderId === ord.id_pesanan) return;
    setPayingOrderId(ord.id_pesanan);
    try {
      let trx = trxByOrderId[ord.id_pesanan] ?? ord.transaksi ?? null;
      if (!trx) {
        const res = await getTransaksiByPesananId(ord.id_pesanan);
        trx = res.data;
        if (trx) {
          setTrxByOrderId((prev) => ({ ...prev, [ord.id_pesanan]: trx as TransaksiInfo }));
        }
      }
      if (!trx) {
        showToast('Data transaksi belum tersedia untuk pesanan ini.', 'error');
        return;
      }

      const shouldForceNew = forceNew || isPaymentRetryable(trx.status_pembayaran);
      if (shouldForceNew || (!trx.snap_token && !trx.snap_url)) {
        const snapRes = await createSnapByTransaksiId(trx.id_transaksi, {
          force_new: shouldForceNew,
        });
        trx = snapRes.data;
        setTrxByOrderId((prev) => ({ ...prev, [ord.id_pesanan]: snapRes.data }));
      }

      const activeTrx = trx;
      const mode = await openMidtransSnap({
        snapToken: activeTrx.snap_token,
        snapUrl: activeTrx.snap_url,
        callbacks: {
          onSuccess: () => {
            showToast('Pembayaran berhasil diproses. Memperbarui status...', 'success');
            void handleSyncMemberPayment(activeTrx, ord.id_pesanan, true);
          },
          onPending: () => {
            showToast(
              'Pembayaran menunggu penyelesaian. Ikuti instruksi di Midtrans.',
              'info'
            );
            void handleSyncMemberPayment(activeTrx, ord.id_pesanan, true);
          },
          onError: () => {
            showToast('Pembayaran Midtrans gagal diproses.', 'error');
            void handleSyncMemberPayment(activeTrx, ord.id_pesanan, true);
          },
          onClose: () => {
            void handleSyncMemberPayment(activeTrx, ord.id_pesanan, true);
          },
        },
      });

      if (mode === 'redirect') {
        showToast('Halaman pembayaran Midtrans dibuka di tab baru.', 'info');
      } else if (mode === 'unavailable') {
        showToast('Tautan pembayaran Midtrans belum tersedia.', 'error');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal membuka halaman pembayaran Midtrans.';
      showToast(msg, 'error');
    } finally {
      setPayingOrderId((curr) => (curr === ord.id_pesanan ? null : curr));
    }
  };

  const selectedTrx = selectedOrder
    ? trxByOrderId[selectedOrder.id_pesanan] ?? selectedOrder.transaksi ?? null
    : null;
  const selectedPayStatus =
    selectedTrx?.status_pembayaran ?? selectedOrder?.status_pembayaran;

  const activeOrdersCount = overviewOrders.filter(
    (ord) => ord.status_pesanan !== 'selesai' && ord.status_pesanan !== 'dibatalkan'
  ).length;

  const displayName =
    profile?.nama_lengkap || currentUser?.nama_lengkap || currentUser?.email || 'Member';

  return (
    <div className="flex-1 flex flex-col min-h-full p-4 sm:p-6 lg:p-8 gap-6">
      <header className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e2e8f0]">
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0f172a] leading-tight">
            {memberTab === 'BERANDA' && 'Beranda Member'}
            {memberTab === 'PESAN' && 'Pesan Laundry Baru'}
            {memberTab === 'RIWAYAT' && 'Riwayat Pesanan'}
            {memberTab === 'VOUCHER' && 'Voucher & Promo'}
            {memberTab === 'PROFIL' && 'Profil & Alamat Utama'}
          </h1>
          {memberTab === 'BERANDA' ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] mt-1">
              <span className="font-medium text-[#0f172a]">Halo {displayName}</span>
              <span aria-hidden="true">·</span>
              {profile?.alamat ? (
                <button
                  type="button"
                  onClick={() => setMemberTab('PROFIL')}
                  title={profile.alamat}
                  className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0f172a] cursor-pointer transition-colors min-w-0"
                >
                  <MapPin size={13} weight="fill" className="text-[#64748b] shrink-0" aria-hidden="true" />
                  <span className="max-w-[260px] sm:max-w-[380px] truncate">{profile.alamat}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMemberTab('PROFIL')}
                  className="text-[#1d56d8] hover:underline font-medium cursor-pointer"
                >
                  Atur alamat penjemputan
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              {memberTab === 'PESAN' &&
                'Alamat utama dan voucher promo member Anda terhubung otomatis.'}
              {memberTab === 'RIWAYAT' &&
                'Daftar riwayat pesanan beserta rincian tagihan & invoice transaksi.'}
              {memberTab === 'VOUCHER' &&
                'Pilih voucher aktif untuk langsung digunakan pada pesanan laundry baru.'}
              {memberTab === 'PROFIL' &&
                'Perbarui kontak WhatsApp dan titik Google Maps penjemputan utama.'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {memberTab === 'BERANDA' && (
            <button
              type="button"
              onClick={handleStartOrder}
              className="inline-flex items-center justify-center gap-1.5 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-xs sm:text-sm h-10 px-4 rounded-lg transition duration-150 ease-out cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <Plus size={15} weight="bold" aria-hidden="true" />
              <span>Pesan Laundry</span>
            </button>
          )}
          {memberTab !== 'PESAN' && (
            <button
              type="button"
              onClick={() => {
                void loadProfileAndVouchers();
                void loadOverviewOrders();
                void loadOrders(ordersPage, ordersStatusFilter);
              }}
              className="inline-flex items-center gap-1.5 bg-white border border-[#e2e8f0] hover:border-[#cbd5e1] hover:bg-[#f8fafc] text-xs font-semibold text-[#475569] hover:text-[#0f172a] h-10 px-3.5 rounded-lg cursor-pointer transition duration-150 ease-out active:scale-[0.98]"
            >
              <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
              <span>Muat Ulang</span>
            </button>
          )}
        </div>
      </header>

      {dataError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2.5"
        >
          <WarningCircle size={18} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
          <span>{dataError}</span>
        </div>
      )}

      {/* =========================================================================
          BERANDA MEMBER
      ========================================================================== */}
      {memberTab === 'BERANDA' && (
        <div className="animate-enter space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-[#e2e8f0] rounded-xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                  <Ticket size={15} weight="fill" className="text-[#1d56d8]" aria-hidden="true" />
                  <span>Voucher Tersedia</span>
                </div>
                <p className="text-2xl font-bold text-[#0f172a] tabular-nums">
                  {isLoadingVouchers ? '...' : `${vouchers.length} Promo`}
                </p>
                <p className="text-xs text-[#64748b]">Siap dipakai saat checkout</p>
              </div>
              <button
                type="button"
                onClick={() => setMemberTab('VOUCHER')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d56d8] hover:text-[#1646b8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Lihat Voucher</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                  <ClockCounterClockwise size={15} weight="bold" className="text-[#1d56d8]" aria-hidden="true" />
                  <span>Pesanan Berjalan</span>
                </div>
                <p className="text-2xl font-bold text-[#0f172a] tabular-nums">
                  {isLoadingOrders ? '...' : `${activeOrdersCount} Aktif`}
                </p>
                <p className="text-xs text-[#64748b] tabular-nums">
                  Total {overviewTotal} transaksi tercatat
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMemberTab('RIWAYAT')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d56d8] hover:text-[#1646b8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Buka Riwayat</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </section>

          <section className="bg-white border border-[#e2e8f0] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#f1f5f9] flex items-center justify-between gap-3">
              <h2 className="font-semibold text-[#0f172a] text-sm">Pesanan Terakhir</h2>
              <button
                type="button"
                onClick={() => setMemberTab('RIWAYAT')}
                className="inline-flex items-center gap-1 text-xs text-[#1d56d8] hover:text-[#1646b8] font-semibold hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>Semua Riwayat</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>

            {isLoadingOrders && overviewOrders.length === 0 ? (
              <div className="divide-y divide-[#f1f5f9]">
                {[1, 2].map((i) => (
                  <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="h-3.5 w-32 rounded bg-[#f1f5f9] animate-pulse" />
                      <div className="h-4 w-48 rounded bg-[#f1f5f9] animate-pulse" />
                    </div>
                    <div className="h-5 w-24 rounded bg-[#f1f5f9] animate-pulse" />
                  </div>
                ))}
              </div>
            ) : overviewOrders.length === 0 ? (
              <div className="px-5 py-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#0f172a]">Belum ada riwayat pesanan</p>
                <p className="text-xs text-[#64748b]">
                  Buat pesanan pertama Anda untuk mulai memantau cucian di sini.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleStartOrder}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d56d8] hover:text-[#1646b8] hover:underline cursor-pointer"
                  >
                    <span>Pesan sekarang</span>
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#f1f5f9]">
                {overviewOrders.slice(0, 3).map((ord) => (
                  <button
                    key={ord.id_pesanan}
                    type="button"
                    onClick={() => handleOpenOrderDetail(ord, true)}
                    className="w-full text-left px-5 py-3.5 hover:bg-[#f8fafc] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors cursor-pointer"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-xs text-[#0f172a] bg-[#f8fafc] border border-[#e2e8f0] px-2 py-0.5 rounded">
                          {formatShortId(ord.id_pesanan)}
                        </span>
                        <span className="text-xs text-[#64748b] tabular-nums">
                          {formatDateTimeID(ord.created_at)}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-[#0f172a] truncate">
                        {ord.jenis_cucian}
                        {typeof ord.berat === 'number' ? ` · ${ord.berat} kg` : ''}
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="text-sm font-bold text-[#0f172a] tabular-nums">
                        {formatRupiah(ord.total_harga)}
                      </span>
                      <OrderStatusBadge status={ord.status_pesanan} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#e2e8f0] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <MapPin size={16} weight="fill" className="text-[#1d56d8] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-semibold text-[#0f172a]">Outlet {OUTLET_INFO.name}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{OUTLET_INFO.fullAddress}</p>
                <p className="text-[11px] text-[#64748b] tabular-nums">
                  Buka setiap hari {OUTLET_INFO.operationalHours}
                </p>
              </div>
            </div>
            <a
              href={buildGoogleMapsDirectionsUrl(OUTLET_INFO.lat, OUTLET_INFO.lng, OUTLET_INFO.fullAddress)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d56d8] hover:text-[#1646b8] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Buka Maps</span>
              <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
            </a>
          </section>
        </div>
      )}

      {/* =========================================================================
          PESAN LAUNDRY BARU (TERTANAM DI PORTAL MEMBER)
      ========================================================================== */}
      {memberTab === 'PESAN' && (
        <PelangganTamuFlow
          embeddedMode="member"
          onOrderCompletedGoToHistory={() => {
            setMemberTab('RIWAYAT');
            setOrdersPage(1);
            setOrdersStatusFilter('ALL');
            void loadOverviewOrders();
            void loadOrders(1, 'ALL');
          }}
        />
      )}

      {/* =========================================================================
          RIWAYAT PESANAN & INVOICE
      ========================================================================== */}
      {memberTab === 'RIWAYAT' && (
        <div className="animate-enter grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div
            className={`no-print ${
              showMobileDetail && selectedOrder ? 'hidden lg:flex' : 'flex'
            } lg:col-span-2 bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex-col gap-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] pb-3.5">
              <h2 className="font-bold text-[#0f2342] text-base">Daftar Pesanan Anda</h2>
              <select
                aria-label="Filter status pesanan"
                value={ordersStatusFilter}
                onChange={(e) => {
                  setOrdersStatusFilter(e.target.value);
                  setOrdersPage(1);
                }}
                className="bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0f2342] cursor-pointer"
              >
                <option value="ALL">Semua Status</option>
                {ORDER_FILTER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {getOrderStatusMeta(st).label}
                  </option>
                ))}
              </select>
            </div>

            {isLoadingOrders ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] animate-pulse" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="border border-dashed border-[#cbd5e1] bg-[#f8fafc] rounded-xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-[#0f2342]">Tidak ada pesanan ditemukan</p>
                <p className="text-xs text-[#64748b]">
                  Ubah filter status atau buat pesanan laundry baru.
                </p>
              </div>
            ) : (
              <>
                <div className="md:hidden space-y-3">
                  {orders.map((ord) => {
                    const isSelected = selectedOrder?.id_pesanan === ord.id_pesanan;
                    return (
                      <button
                        key={ord.id_pesanan}
                        type="button"
                        onClick={() => handleOpenOrderDetail(ord)}
                        className={`w-full text-left border rounded-xl p-4 space-y-2.5 cursor-pointer transition duration-150 ease-out active:scale-[0.99] ${
                          isSelected
                            ? 'border-[#1d56d8] bg-[#eef4ff]/60'
                            : 'border-[#e2e8f0] bg-[#f8fafc]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-xs text-[#0f2342]">
                            {formatShortId(ord.id_pesanan)}
                          </span>
                          <OrderStatusBadge status={ord.status_pesanan} />
                        </div>
                        <p className="text-xs font-semibold text-[#0f2342]">{ord.jenis_cucian}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-[#e2e8f0]">
                          <span className="font-extrabold text-sm text-[#1d56d8] tabular-nums">
                            {formatRupiah(ord.total_harga)}
                          </span>
                          <span className="text-xs text-[#64748b] tabular-nums">
                            {formatDateTimeID(ord.created_at)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="hidden md:block border border-[#e2e8f0] rounded-xl overflow-hidden">
                  <div className="bg-[#f8fafc] px-4 py-2.5 border-b border-[#e2e8f0] grid grid-cols-12 gap-3 text-xs font-bold text-[#475569]">
                    <span className="col-span-3">ID & Tanggal</span>
                    <span className="col-span-3">Jenis Cucian</span>
                    <span className="col-span-3 text-right">Total</span>
                    <span className="col-span-3 text-right">Status</span>
                  </div>
                  <div className="divide-y divide-[#e2e8f0]">
                    {orders.map((ord) => {
                      const isSelected = selectedOrder?.id_pesanan === ord.id_pesanan;
                      return (
                        <button
                          key={ord.id_pesanan}
                          type="button"
                          onClick={() => handleOpenOrderDetail(ord)}
                          className={`w-full text-left px-4 py-3.5 grid grid-cols-12 gap-3 items-center cursor-pointer transition duration-150 ease-out ${
                            isSelected
                              ? 'bg-[#eef4ff]/70 shadow-[inset_3px_0_0_#1d56d8]'
                              : 'bg-white hover:bg-[#f8fafc]'
                          }`}
                        >
                          <span className="col-span-3 min-w-0 block">
                            <span className="inline-block font-mono font-bold text-xs text-[#0f2342]">
                              {formatShortId(ord.id_pesanan)}
                            </span>
                            <span className="block text-[11px] text-[#64748b] tabular-nums mt-0.5">
                              {formatDateTimeID(ord.created_at)}
                            </span>
                          </span>
                          <span className="col-span-3 min-w-0 block">
                            <span className="block text-xs font-semibold text-[#0f2342] truncate">
                              {ord.jenis_cucian}
                            </span>
                            {typeof ord.berat === 'number' && (
                              <span className="block text-[11px] text-[#64748b] tabular-nums mt-0.5">
                                {ord.berat} kg
                              </span>
                            )}
                          </span>
                          <span className="col-span-3 text-right font-extrabold text-xs text-[#0f2342] tabular-nums whitespace-nowrap">
                            {formatRupiah(ord.total_harga)}
                          </span>
                          <span className="col-span-3 flex justify-end">
                            <OrderStatusBadge status={ord.status_pesanan} short />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {ordersPagination && ordersPagination.total_pages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-[#e2e8f0] text-xs">
                <span className="text-[#64748b] tabular-nums">
                  Halaman {ordersPagination.page} dari {ordersPagination.total_pages} ({ordersPagination.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={ordersPage <= 1 || isLoadingOrders}
                    onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
                    className="px-3 h-8 rounded-lg border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] font-semibold text-[#0f2342] disabled:opacity-50 cursor-pointer"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={ordersPage >= ordersPagination.total_pages || isLoadingOrders}
                    onClick={() => setOrdersPage((p) => p + 1)}
                    className="px-3 h-8 rounded-lg border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] font-semibold text-[#0f2342] disabled:opacity-50 cursor-pointer"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
          </div>

          {selectedOrder && (
            <div
              className={`${
                showMobileDetail ? 'flex' : 'hidden lg:flex'
              } bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] print:border-0 print:shadow-none flex-col gap-5`}
            >
              <button
                type="button"
                onClick={() => setShowMobileDetail(false)}
                className="no-print lg:hidden inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#1d56d8] bg-[#eef4ff] border border-[#c7dafc] px-3 h-9 rounded-lg cursor-pointer"
              >
                <ArrowLeft size={14} weight="bold" aria-hidden="true" />
                <span>Kembali ke Daftar Riwayat</span>
              </button>

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#1d56d8]">Invoice Pesanan</span>
                  <p className="text-[11px] text-[#64748b] mt-0.5">
                    {OUTLET_INFO.name} · {OUTLET_INFO.shortAddress}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <h2 className="font-mono text-xs font-bold text-[#0f2342] break-all">
                      {selectedOrder.id_pesanan}
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(selectedOrder.id_pesanan, 'order-id', 'ID Pesanan')
                      }
                      aria-label="Salin ID pesanan"
                      className="no-print p-1 rounded-md text-[#64748b] hover:text-[#1d56d8] hover:bg-[#eef4ff] cursor-pointer shrink-0"
                    >
                      {copiedKey === 'order-id' ? (
                        <Check size={14} weight="bold" className="text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy size={14} weight="bold" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-[#64748b] mt-1 tabular-nums">
                    {formatDateTimeID(selectedOrder.created_at)}
                  </p>
                </div>
                <OrderStatusBadge status={selectedOrder.status_pesanan} />
              </div>

              <div className="border-t border-b border-dashed border-[#cbd5e1] py-4 text-xs space-y-2.5">
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748b]">Jenis Cucian</span>
                  <span className="font-semibold text-[#0f2342] text-right">
                    {selectedOrder.jenis_cucian}
                  </span>
                </div>
                {typeof selectedOrder.berat === 'number' && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#64748b]">Berat</span>
                    <span className="font-semibold text-[#0f2342] tabular-nums">
                      {selectedOrder.berat} kg
                    </span>
                  </div>
                )}
                {selectedOrder.alamat_jemput && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#64748b] shrink-0">Alamat Jemput</span>
                    <span className="text-[#0f2342] text-right">
                      {selectedOrder.alamat_jemput}
                    </span>
                  </div>
                )}
                {selectedOrder.biaya_logistik && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#64748b]">Biaya Logistik</span>
                    <span className="text-[#0f2342] tabular-nums">
                      {formatRupiah(selectedOrder.biaya_logistik)}
                    </span>
                  </div>
                )}
                {selectedPayStatus && (
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-[#64748b]">Status Pembayaran</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        getPaymentStatusMeta(selectedPayStatus).badgeClass
                      }`}
                    >
                      {getPaymentStatusMeta(selectedPayStatus).label}
                    </span>
                  </div>
                )}
                {selectedTrx?.metode_pembayaran && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#64748b]">Metode Bayar</span>
                    <span className="font-semibold text-[#0f2342] text-right">
                      {getPaymentMethodLabel(selectedTrx.metode_pembayaran)}
                    </span>
                  </div>
                )}
                {selectedTrx?.waktu_bayar && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#64748b]">Waktu Lunas</span>
                    <span className="text-emerald-700 font-medium tabular-nums text-right">
                      {formatDateTimeID(selectedTrx.waktu_bayar)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-3 border-t border-[#e2e8f0] text-sm font-bold">
                  <span className="text-[#0f2342]">Total Tagihan</span>
                  <span className="text-[#1d56d8] text-base font-extrabold tabular-nums">
                    {formatRupiah(selectedOrder.total_harga)}
                  </span>
                </div>
              </div>

              {loadingTrxOrderId === selectedOrder.id_pesanan && !selectedTrx && (
                <div className="no-print flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5 text-xs text-[#64748b]">
                  <CircleNotch size={15} weight="bold" className="animate-spin text-[#1d56d8]" aria-hidden="true" />
                  <span>Memuat detail transaksi pembayaran...</span>
                </div>
              )}

              {selectedTrx &&
                !isPaymentSettled(selectedTrx.status_pembayaran) &&
                selectedOrder.status_pesanan !== 'dibatalkan' && (
                  <div className="no-print rounded-xl border border-[#c7dafc] bg-[#eef4ff]/60 p-4 space-y-2.5">
                    <p className="text-xs font-bold text-[#0f2342]">
                      {isCashPaymentMethod(selectedTrx.metode_pembayaran)
                        ? 'Pembayaran Tunai / COD Menunggu Konfirmasi'
                        : isPaymentRetryable(selectedTrx.status_pembayaran)
                        ? 'Pembayaran Sebelumnya Belum Selesai'
                        : 'Pembayaran Online Tersedia'}
                    </p>
                    <p className="text-[11px] text-[#475569] leading-relaxed">
                      {isCashPaymentMethod(selectedTrx.metode_pembayaran)
                        ? 'Tagihan tunai akan dikonfirmasi oleh kasir outlet atau kurir saat serah terima.'
                        : 'Selesaikan tagihan melalui Midtrans Snap (QRIS, e-Wallet, atau Virtual Account), lalu sinkronkan status.'}
                    </p>
                    <div className="flex flex-col gap-2 pt-0.5">
                      {!isCashPaymentMethod(selectedTrx.metode_pembayaran) && (
                        <button
                          type="button"
                          disabled={payingOrderId === selectedOrder.id_pesanan}
                          onClick={() =>
                            void handlePayMemberOrder(
                              selectedOrder,
                              isPaymentRetryable(selectedTrx.status_pembayaran)
                            )
                          }
                          className="w-full inline-flex items-center justify-center gap-2 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-xs h-10 px-4 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
                        >
                          {payingOrderId === selectedOrder.id_pesanan ? (
                            <CircleNotch size={15} weight="bold" className="animate-spin" aria-hidden="true" />
                          ) : (
                            <CreditCard size={15} weight="bold" aria-hidden="true" />
                          )}
                          <span>
                            {payingOrderId === selectedOrder.id_pesanan
                              ? 'Membuka Midtrans...'
                              : isPaymentRetryable(selectedTrx.status_pembayaran)
                              ? 'Buat Ulang Pembayaran Midtrans'
                              : `Bayar via Midtrans (${formatRupiah(selectedTrx.nominal)})`}
                          </span>
                        </button>
                      )}

                      {selectedTrx.snap_url &&
                        !isCashPaymentMethod(selectedTrx.metode_pembayaran) &&
                        !isPaymentRetryable(selectedTrx.status_pembayaran) && (
                          <a
                            href={selectedTrx.snap_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-1.5 bg-white border border-[#cbd5e1] hover:bg-slate-50 text-xs font-semibold text-[#0f2342] h-9 rounded-lg"
                          >
                            <span>Buka Tautan Midtrans Snap</span>
                            <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                          </a>
                        )}

                      <button
                        type="button"
                        disabled={syncingOrderId === selectedOrder.id_pesanan}
                        onClick={() =>
                          void handleSyncMemberPayment(
                            selectedTrx,
                            selectedOrder.id_pesanan
                          )
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-white border border-[#cbd5e1] hover:bg-slate-50 text-xs font-semibold text-[#334155] h-9 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
                      >
                        {syncingOrderId === selectedOrder.id_pesanan ? (
                          <CircleNotch size={14} weight="bold" className="animate-spin" aria-hidden="true" />
                        ) : (
                          <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
                        )}
                        <span>
                          {isCashPaymentMethod(selectedTrx.metode_pembayaran)
                            ? 'Muat Ulang Status'
                            : 'Sinkronkan Status Pembayaran'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

              <button
                type="button"
                onClick={() => window.print()}
                className="no-print w-full inline-flex items-center justify-center gap-2 bg-[#f8fafc] border border-[#cbd5e1] hover:bg-slate-100 text-xs font-bold text-[#0f2342] h-11 rounded-lg cursor-pointer whitespace-nowrap active:scale-[0.98]"
              >
                <Receipt size={16} weight="bold" aria-hidden="true" />
                <span>Cetak / Simpan Invoice</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VOUCHER DISKON (COUPON TICKET CARDS)
      ========================================================================== */}
      {memberTab === 'VOUCHER' && (
        <div className="animate-enter bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
          {isLoadingVouchers ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-40 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] animate-pulse" />
              ))}
            </div>
          ) : vouchers.length === 0 ? (
            <div className="border border-dashed border-[#cbd5e1] bg-[#f8fafc] rounded-xl p-8 text-center space-y-2">
              <Ticket size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-[#0f2342]">Belum ada voucher aktif</p>
              <p className="text-xs text-[#64748b]">
                Promo dan diskon member terbaru akan muncul di halaman ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vouchers.map((v) => {
                return (
                  <div
                    key={v.id_voucher}
                    className="relative border border-[#c7dafc] bg-[#f8fafc] rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#eef4ff] text-[#1d56d8] border border-[#c7dafc] px-2.5 py-0.5 rounded-lg">
                          <Ticket size={14} weight="fill" aria-hidden="true" />
                          <span>Voucher Promo</span>
                        </span>
                        <span className="text-[11px] font-medium text-[#64748b] tabular-nums">
                          s/d {formatDateID(v.tanggal_akhir)}
                        </span>
                      </div>
                      <p className="text-2xl font-extrabold text-[#1d56d8] tabular-nums pt-1">
                        Potongan {formatRupiah(v.nilai_diskon)}
                      </p>
                      <p className="text-xs text-[#475569] tabular-nums">
                        Periode: {formatDateID(v.tanggal_mulai)} – {formatDateID(v.tanggal_akhir)}
                      </p>
                    </div>

                    <div className="relative border-t border-dashed border-[#cbd5e1] bg-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className="absolute -left-2 -top-2 size-4 rounded-full bg-white border-r border-[#c7dafc]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -right-2 -top-2 size-4 rounded-full bg-white border-l border-[#c7dafc]"
                      />

                      <p className="font-mono font-bold text-sm text-[#0f2342] tracking-wider">
                        {v.kode}
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          setPreselectedVoucherId(v.id_voucher);
                          showToast(`Voucher ${v.kode} siap dipakai pada formulir pesanan.`, 'success');
                          setMemberTab('PESAN');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 font-semibold text-xs px-4 h-9 rounded-lg shrink-0 cursor-pointer whitespace-nowrap transition duration-150 ease-out active:scale-[0.98] bg-[#1d56d8] hover:bg-[#1646b8] text-white"
                      >
                        <Ticket size={14} weight="bold" aria-hidden="true" />
                        <span>Pakai Voucher</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#475569] bg-[#f8fafc] p-3.5 rounded-xl border border-[#e2e8f0]">
            <Info size={16} weight="fill" className="text-[#1d56d8] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              Voucher yang dipilih akan langsung terpasang pada formulir Pesan Laundry.
            </span>
          </div>
        </div>
      )}

      {/* =========================================================================
          PROFIL MEMBER
      ========================================================================== */}
      {memberTab === 'PROFIL' && (
        <div className="animate-enter grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
            <div className="flex items-center gap-4 pb-4 border-b border-[#e2e8f0]">
              <div className="size-12 rounded-xl bg-[#eef4ff] border border-[#c7dafc] text-[#1d56d8] font-bold text-base flex items-center justify-center shrink-0">
                <UserCircle size={24} weight="fill" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-[#0f2342] text-base truncate">{displayName}</h2>
                <p className="text-xs text-[#64748b] truncate">
                  {profile?.email || currentUser?.email}
                </p>
              </div>
            </div>

            {isLoadingProfile ? (
              <div className="h-48 rounded-xl bg-[#f8fafc] animate-pulse" />
            ) : (
              <form
                onSubmit={profileForm.handleSubmit(handleSaveProfile, onProfileInvalid)}
                noValidate
                className="space-y-4 text-xs"
              >
                <div>
                  <label
                    htmlFor="member-nama"
                    className="block font-bold text-[#0f2342] mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="member-nama"
                    type="text"
                    disabled={isSavingProfile}
                    aria-invalid={Boolean(profileErrors.nama_lengkap)}
                    {...profileForm.register('nama_lengkap')}
                    className={`w-full bg-[#f8fafc] focus:bg-white border rounded-lg px-3.5 py-2.5 text-sm text-[#0f2342] ${
                      profileErrors.nama_lengkap
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                    }`}
                  />
                  {profileErrors.nama_lengkap && (
                    <p className="text-red-600 mt-1 font-medium">
                      {profileErrors.nama_lengkap.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="member-telp"
                    className="block font-bold text-[#0f2342] mb-1.5"
                  >
                    Nomor WhatsApp
                  </label>
                  <input
                    id="member-telp"
                    type="tel"
                    disabled={isSavingProfile}
                    aria-invalid={Boolean(profileErrors.no_telp)}
                    {...profileForm.register('no_telp')}
                    className={`w-full bg-[#f8fafc] focus:bg-white border rounded-lg px-3.5 py-2.5 text-sm text-[#0f2342] tabular-nums ${
                      profileErrors.no_telp
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                    }`}
                  />
                  {profileErrors.no_telp && (
                    <p className="text-red-600 mt-1 font-medium">
                      {profileErrors.no_telp.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="member-alamat"
                    className="block font-bold text-[#0f2342] mb-1.5"
                  >
                    Alamat Utama Penjemputan
                  </label>
                  <textarea
                    id="member-alamat"
                    rows={3}
                    disabled={isSavingProfile}
                    aria-invalid={Boolean(profileErrors.alamat)}
                    {...profileForm.register('alamat')}
                    placeholder="Masukkan alamat lengkap Anda..."
                    className={`w-full bg-[#f8fafc] focus:bg-white border rounded-lg px-3.5 py-2.5 text-sm text-[#0f2342] ${
                      profileErrors.alamat
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                    }`}
                  />
                  {profileErrors.alamat && (
                    <p className="text-red-600 mt-1 font-medium">
                      {profileErrors.alamat.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0f2342]">Koordinat Google Maps</span>
                  <button
                    type="button"
                    disabled={isLocating || isSavingProfile}
                    onClick={handleDetectLocation}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d56d8] bg-[#eef4ff] hover:bg-blue-100 border border-[#c7dafc] px-3 py-1.5 rounded-lg cursor-pointer active:scale-[0.98]"
                  >
                    {isLocating ? (
                      <CircleNotch size={14} weight="bold" className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Crosshair size={14} weight="bold" aria-hidden="true" />
                    )}
                    <span>Deteksi GPS</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="member-lat" className="block text-[#475569] mb-1">
                      Latitude
                    </label>
                    <input
                      id="member-lat"
                      type="number"
                      step="any"
                      disabled={isSavingProfile}
                      aria-invalid={Boolean(profileErrors.latitude)}
                      {...profileForm.register('latitude', { valueAsNumber: true })}
                      className={`w-full bg-[#f8fafc] focus:bg-white border rounded-lg px-3 py-2 font-mono text-xs text-[#0f2342] tabular-nums ${
                        profileErrors.latitude
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                      }`}
                    />
                    {profileErrors.latitude && (
                      <p className="text-red-600 mt-1 font-medium">
                        {profileErrors.latitude.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="member-lng" className="block text-[#475569] mb-1">
                      Longitude
                    </label>
                    <input
                      id="member-lng"
                      type="number"
                      step="any"
                      disabled={isSavingProfile}
                      aria-invalid={Boolean(profileErrors.longitude)}
                      {...profileForm.register('longitude', { valueAsNumber: true })}
                      className={`w-full bg-[#f8fafc] focus:bg-white border rounded-lg px-3 py-2 font-mono text-xs text-[#0f2342] tabular-nums ${
                        profileErrors.longitude
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                      }`}
                    />
                    {profileErrors.longitude && (
                      <p className="text-red-600 mt-1 font-medium">
                        {profileErrors.longitude.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="inline-flex items-center justify-center gap-2 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-xs h-10 px-5 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
                  >
                    {isSavingProfile ? (
                      <>
                        <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <span>Simpan Profil & Alamat</span>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer active:scale-[0.98] disabled:opacity-60"
                  >
                    <SignOut size={16} weight="bold" aria-hidden="true" />
                    <span>{isLoggingOut ? 'Keluar...' : 'Keluar Akun'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="bg-white border border-[#dce5f0] rounded-2xl overflow-hidden shadow-[var(--shadow-card)]">
            <div className="bg-[#f8fafc] px-4 py-3 border-b border-[#e2e8f0] flex items-center justify-between text-xs font-bold text-[#0f2342]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={16} weight="fill" className="text-[#1d56d8]" aria-hidden="true" />
                <span>Lokasi Alamat Utama</span>
              </span>
              <a
                href={buildGoogleMapsDirectionsUrl(watchedLat, watchedLng, watchedAlamat)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1d56d8] hover:underline inline-flex items-center gap-1"
              >
                <span>Buka Google Maps</span>
                <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
              </a>
            </div>
            <div className="h-72 bg-slate-100">
              <iframe
                title="Peta Alamat Member"
                src={buildGoogleMapsEmbedUrl(watchedLat, watchedLng, watchedAlamat)}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
