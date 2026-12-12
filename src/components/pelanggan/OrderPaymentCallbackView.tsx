'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  Clock,
  Copy,
  CreditCard,
  CircleNotch,
  MagnifyingGlass,
  WarningCircle,
  XCircle,
} from '@phosphor-icons/react';
import BrandMark from '@/components/ui/BrandMark';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/lib/api/client';
import { getPesananById, trackGuestPesanan } from '@/lib/api/pesanan.api';
import {
  createSnapByPesananId,
  getTransaksiByPesananId,
  syncMidtransStatus,
} from '@/lib/api/transaksi.api';
import { formatDateTimeID, formatRupiah } from '@/lib/format';
import { readGuestRecentOrders, saveGuestRecentOrder } from '@/lib/guestHistory';
import { loadMidtransSnapScript, openMidtransSnap } from '@/lib/midtrans';
import {
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  isCashPaymentMethod,
  isPaymentRetryable,
  isPaymentSettled,
} from '@/lib/status';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_BASE, cn } from '@/lib/ui';
import { PesananItem, TrackPesananResponse, TransaksiInfo } from '@/types';

interface OrderPaymentCallbackViewProps {
  orderId: string;
  midtransOrderId?: string;
  statusCode?: string;
  transactionStatus?: string;
}

function mapMidtransQueryStatus(raw?: string): string {
  if (!raw) return 'pending';
  const s = raw.trim().toLowerCase();
  if (s === 'capture' || s === 'settlement') return 'settlement';
  if (s === 'expire') return 'expired';
  if (s === 'cancel' || s === 'deny' || s === 'pending' || s === 'success') {
    return s;
  }
  return 'pending';
}

export default function OrderPaymentCallbackView({
  orderId,
  midtransOrderId,
  statusCode,
  transactionStatus,
}: OrderPaymentCallbackViewProps) {
  const { authReady, currentUser, showToast } = useApp();

  const [order, setOrder] = useState<PesananItem | null>(null);
  const [trx, setTrx] = useState<TransaksiInfo | null>(null);
  const [tracked, setTracked] = useState<TrackPesananResponse | null>(null);
  const [guestPhone, setGuestPhone] = useState<string>('');
  const [needsPhoneVerification, setNeedsPhoneVerification] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isPaying, setIsPaying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const autoSyncedRef = useRef<boolean>(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void loadMidtransSnapScript();
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const loadAuthenticatedState = useCallback(
    async (withSync: boolean) => {
      setErrorMsg(null);
      const [orderRes, trxRes] = await Promise.allSettled([
        getPesananById(orderId),
        getTransaksiByPesananId(orderId),
      ]);

      let nextOrder: PesananItem | null = null;
      let nextTrx: TransaksiInfo | null = null;

      if (orderRes.status === 'fulfilled' && orderRes.value.data) {
        nextOrder = orderRes.value.data;
        setOrder(nextOrder);
        if (nextOrder.transaksi) {
          nextTrx = nextOrder.transaksi;
        }
      }

      if (trxRes.status === 'fulfilled' && trxRes.value.data) {
        nextTrx = trxRes.value.data;
      }

      if (
        withSync &&
        nextTrx?.id_transaksi &&
        !isPaymentSettled(nextTrx.status_pembayaran) &&
        !isCashPaymentMethod(nextTrx.metode_pembayaran)
      ) {
        try {
          const syncRes = await syncMidtransStatus(nextTrx.id_transaksi);
          if (syncRes.data) {
            nextTrx = syncRes.data;
          }
        } catch (err) {
          if (!(err instanceof ApiError) || err.status !== 502) {
            const msg =
              err instanceof ApiError ? err.message : 'Gagal menyinkronkan status Midtrans.';
            setErrorMsg(msg);
          }
        }
      }

      if (nextTrx) {
        setTrx(nextTrx);
      }

      if (!nextOrder && orderRes.status === 'rejected') {
        const err = orderRes.reason;
        setErrorMsg(
          err instanceof ApiError ? err.message : 'Gagal memuat detail pesanan.'
        );
      }
    },
    [orderId]
  );

  const loadGuestState = useCallback(
    async (phone: string) => {
      setErrorMsg(null);
      const res = await trackGuestPesanan({
        id_pesanan: orderId,
        no_telp: phone.trim(),
      });
      setTracked(res.data);
      setNeedsPhoneVerification(false);
      saveGuestRecentOrder({
        id_pesanan: res.data.id_pesanan,
        no_telp: phone.trim(),
        jenis_cucian: res.data.jenis_cucian,
        berat: res.data.berat,
        total_harga: res.data.total_harga,
        status_pesanan: res.data.status_pesanan,
        status_pembayaran: res.data.status_pembayaran,
        updated_at: new Date().toISOString(),
      });
    },
    [orderId]
  );

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    Promise.resolve().then(async () => {
      if (cancelled) return;
      setIsLoading(true);
      try {
        if (currentUser) {
          const shouldSync = !autoSyncedRef.current;
          autoSyncedRef.current = true;
          await loadAuthenticatedState(shouldSync);
        } else {
          const matched = readGuestRecentOrders().find(
            (item) => item.id_pesanan === orderId
          );
          if (matched?.no_telp) {
            setGuestPhone(matched.no_telp);
            await loadGuestState(matched.no_telp);
          } else {
            setNeedsPhoneVerification(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat status pembayaran pesanan.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [authReady, currentUser, loadAuthenticatedState, loadGuestState, orderId]);

  const handleRefresh = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setErrorMsg(null);
    try {
      if (currentUser) {
        await loadAuthenticatedState(true);
        showToast('Status pembayaran berhasil diperbarui.', 'success');
      } else if (guestPhone.trim()) {
        await loadGuestState(guestPhone.trim());
        showToast('Status pesanan berhasil diperbarui.', 'success');
      } else {
        setNeedsPhoneVerification(true);
        showToast('Masukkan nomor WhatsApp pemesan untuk memuat status.', 'info');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memperbarui status pembayaran.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleGuestVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestPhone.trim() || isSyncing) return;
    setIsSyncing(true);
    try {
      await loadGuestState(guestPhone.trim());
      showToast('Data pesanan berhasil dimuat.', 'success');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Pesanan tidak ditemukan atau nomor WhatsApp tidak cocok.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const resolvedPaymentStatus =
    trx?.status_pembayaran ||
    order?.status_pembayaran ||
    tracked?.status_pembayaran ||
    mapMidtransQueryStatus(transactionStatus);

  const resolvedOrderStatus = order?.status_pesanan || tracked?.status_pesanan;
  const resolvedTotal = trx?.nominal || order?.total_harga || tracked?.total_harga;
  const resolvedJenis = order?.jenis_cucian || tracked?.jenis_cucian;
  const resolvedMidtransOrderId = trx?.midtrans_order_id || midtransOrderId;

  const settled = isPaymentSettled(resolvedPaymentStatus);
  const retryable = isPaymentRetryable(resolvedPaymentStatus);
  const isCancelledOrder = resolvedOrderStatus === 'dibatalkan';
  const isCash = isCashPaymentMethod(trx?.metode_pembayaran);

  const handlePayNow = async () => {
    if (isPaying) return;
    setIsPaying(true);
    try {
      const snapRes = await createSnapByPesananId(
        orderId,
        { force_new: retryable },
        { skipAuthRefresh: !currentUser }
      );
      setTrx(snapRes.data);
      const mode = await openMidtransSnap({
        snapToken: snapRes.data.snap_token,
        snapUrl: snapRes.data.snap_url,
        callbacks: {
          onSuccess: () => void handleRefresh(),
          onPending: () => void handleRefresh(),
          onError: () => {
            showToast('Pembayaran Midtrans gagal diproses.', 'error');
            void handleRefresh();
          },
          onClose: () => void handleRefresh(),
        },
      });
      if (mode === 'redirect') {
        showToast('Halaman pembayaran Midtrans dibuka di tab baru.', 'info');
      } else if (mode === 'unavailable') {
        showToast('Tautan pembayaran Midtrans belum tersedia.', 'error');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal membuka pembayaran Midtrans.';
      showToast(msg, 'error');
    } finally {
      setIsPaying(false);
    }
  };

  const handleCopyOrderId = async () => {
    try {
      await navigator.clipboard?.writeText(orderId);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
      showToast(`ID Pesanan ${orderId} disalin.`, 'success');
    } catch {
      showToast('Gagal menyalin ID pesanan.', 'error');
    }
  };

  const payMeta = getPaymentStatusMeta(resolvedPaymentStatus);

  const backHref =
    currentUser?.role === 'user'
      ? '/member?tab=riwayat'
      : currentUser?.role === 'admin'
      ? '/admin'
      : currentUser?.role === 'kurir'
      ? '/kurir'
      : '/dashboard';

  const backLabel =
    currentUser?.role === 'user'
      ? 'Riwayat Member'
      : currentUser?.role === 'admin'
      ? 'Panel Admin'
      : currentUser?.role === 'kurir'
      ? 'Portal Kurir'
      : 'Beranda Layanan';

  return (
    <div className="min-h-[100dvh] canvas-texture flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      <header className="max-w-3xl mx-auto w-full flex items-center justify-between gap-4 pb-4 border-b border-[#e2e8f0]">
        <Link href="/dashboard" className="group flex items-center gap-2.5 rounded-lg">
          <BrandMark />
          <span className="font-bold text-base sm:text-lg text-[#0f2342] group-hover:text-[#1d56d8] transition-colors tracking-tight whitespace-nowrap">
            Iqbal Laundry
          </span>
        </Link>

        <Link href={backHref} className={BTN_SECONDARY}>
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      </header>

      <main className="max-w-3xl mx-auto w-full py-6 sm:py-8 flex-1">
        <section className="animate-enter bg-white border border-[#dce5f0] rounded-2xl p-6 sm:p-8 shadow-[var(--shadow-card)] flex flex-col gap-6">
          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
              <CircleNotch
                size={30}
                weight="bold"
                className="animate-spin text-[#1d56d8]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#0f2342]">
                Memeriksa status pembayaran pesanan...
              </p>
              <p className="text-xs text-[#64748b]">
                Menyinkronkan data transaksi dengan gateway Midtrans.
              </p>
            </div>
          ) : (
            <>
              <div
                className={cn(
                  'rounded-xl border p-5 flex items-start gap-3.5',
                  settled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : retryable
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
                )}
              >
                {settled ? (
                  <CheckCircle
                    size={26}
                    weight="fill"
                    className="text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : retryable ? (
                  <XCircle
                    size={26}
                    weight="fill"
                    className="text-red-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Clock
                    size={26}
                    weight="fill"
                    className="text-amber-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
                      {settled
                        ? 'Pembayaran Berhasil Terverifikasi'
                        : retryable
                        ? 'Pembayaran Belum Selesai / Kedaluwarsa'
                        : 'Menunggu Konfirmasi Pembayaran'}
                    </h1>
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                        payMeta.badgeClass
                      )}
                    >
                      {payMeta.label}
                    </span>
                  </div>
                  <p className="text-xs opacity-90 leading-relaxed">
                    {settled
                      ? 'Terima kasih! Pembayaran Anda telah tercatat lunas dan pesanan akan segera diproses oleh outlet.'
                      : retryable
                      ? 'Transaksi pembayaran sebelumnya dibatalkan atau kedaluwarsa. Anda dapat membuat ulang pembayaran di bawah ini.'
                      : 'Jika Anda baru saja menyelesaikan pembayaran di Midtrans, klik tombol cek & sinkronkan status di bawah bila status belum berubah.'}
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2.5"
                >
                  <WarningCircle size={18} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="border border-[#e2e8f0] rounded-xl p-5 bg-[#f8fafc] space-y-3 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#e2e8f0]">
                  <span className="font-bold text-[#0f172a]">Ringkasan Pesanan</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyOrderId()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d56d8] hover:underline cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check size={14} weight="bold" className="text-emerald-600" aria-hidden="true" />
                        <span className="text-emerald-700">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} weight="bold" aria-hidden="true" />
                        <span>Salin ID</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-[#475569]">ID Pesanan</span>
                  <span className="font-mono text-xs font-semibold text-[#0f172a] break-all text-right">
                    {orderId}
                  </span>
                </div>

                {resolvedMidtransOrderId && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[#475569]">Midtrans Order ID</span>
                    <span className="font-mono text-xs font-medium text-[#0f172a] break-all text-right">
                      {resolvedMidtransOrderId}
                    </span>
                  </div>
                )}

                {statusCode && !trx && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[#475569]">Kode Status Midtrans</span>
                    <span className="font-mono text-xs font-medium text-[#0f172a] tabular-nums">
                      {statusCode}
                    </span>
                  </div>
                )}

                {resolvedOrderStatus && (
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-[#475569]">Status Pesanan</span>
                    <span
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                        getOrderStatusMeta(resolvedOrderStatus).badgeClass
                      )}
                    >
                      {getOrderStatusMeta(resolvedOrderStatus).label}
                    </span>
                  </div>
                )}

                {resolvedJenis && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[#475569]">Jenis Cucian</span>
                    <span className="font-semibold text-[#0f172a] text-right">
                      {resolvedJenis}
                    </span>
                  </div>
                )}

                {trx?.metode_pembayaran && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[#475569]">Metode Pembayaran</span>
                    <span className="font-semibold text-[#0f172a] text-right">
                      {getPaymentMethodLabel(trx.metode_pembayaran)}
                    </span>
                  </div>
                )}

                {trx?.waktu_bayar && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[#475569]">Waktu Lunas</span>
                    <span className="font-medium text-emerald-700 tabular-nums text-right">
                      {formatDateTimeID(trx.waktu_bayar)}
                    </span>
                  </div>
                )}

                {resolvedTotal !== undefined && (
                  <div className="flex justify-between items-center gap-3 pt-2.5 border-t border-[#e2e8f0]">
                    <span className="font-bold text-[#0f172a]">Total Tagihan</span>
                    <span className="font-extrabold text-[#1d56d8] text-lg tabular-nums">
                      {formatRupiah(resolvedTotal)}
                    </span>
                  </div>
                )}
              </div>

              {!currentUser && needsPhoneVerification && (
                <form
                  onSubmit={(e) => void handleGuestVerifySubmit(e)}
                  className="border border-[#c7dafc] bg-[#eef4ff]/60 rounded-xl p-4 space-y-3"
                >
                  <p className="text-xs font-bold text-[#0f172a]">
                    Verifikasi Nomor WhatsApp untuk Memuat Detail Pesanan
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="tel"
                      required
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="Masukkan nomor WhatsApp pemesan (08...)"
                      className={cn(INPUT_BASE, 'tabular-nums border-[#cbd5e1] focus:border-[#1d56d8]')}
                    />
                    <button type="submit" disabled={isSyncing} className={BTN_PRIMARY}>
                      {isSyncing ? (
                        <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                      ) : (
                        <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
                      )}
                      <span>Muat Status</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e2e8f0]">
                <div className="flex flex-wrap items-center gap-2.5">
                  {!settled && !isCancelledOrder && !isCash && (
                    <button
                      type="button"
                      disabled={isPaying}
                      onClick={() => void handlePayNow()}
                      className={BTN_PRIMARY}
                    >
                      {isPaying ? (
                        <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                      ) : (
                        <CreditCard size={16} weight="bold" aria-hidden="true" />
                      )}
                      <span>
                        {isPaying
                          ? 'Membuka Midtrans...'
                          : retryable
                          ? 'Buat Ulang Pembayaran'
                          : 'Lanjutkan Pembayaran Midtrans'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void handleRefresh()}
                    className={BTN_SECONDARY}
                  >
                    {isSyncing ? (
                      <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                    ) : (
                      <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
                    )}
                    <span>Cek &amp; Sinkronkan Status</span>
                  </button>
                </div>

                {currentUser?.role === 'user' ? (
                  <Link href="/member?tab=riwayat" className={BTN_PRIMARY}>
                    <span>Riwayat Member</span>
                    <ArrowRight size={16} weight="bold" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link href="/dashboard?view=lacak" className={BTN_SECONDARY}>
                    <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
                    <span>Lacak Pesanan</span>
                  </Link>
                )}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
