'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowCounterClockwise,
  ArrowRight,
  ArrowUpRight,
  Basket,
  Check,
  CheckCircle,
  CircleNotch,
  Copy,
  CreditCard,
  MagnifyingGlass,
  Money,
  Plus,
  Receipt,
} from '@phosphor-icons/react';
import { StepContextHeader } from './OrderStepChrome';
import { formatDateTimeID, formatRupiah } from '@/lib/format';
import {
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  isPaymentRetryable,
} from '@/lib/status';
import { BTN_PRIMARY, BTN_SECONDARY, cn } from '@/lib/ui';
import {
  AuthUser,
  CreatePesananResponse,
  GuestView,
  PaymentMethodChoice,
  TransaksiInfo,
} from '@/types';

interface OrderResultStepProps {
  createdOrder: CreatePesananResponse | null;
  trx: TransaksiInfo | null | undefined;
  paymentMethod: PaymentMethodChoice;
  isMidtransOrder: boolean;
  effectivePayStatus: string;
  hasMidtransLink: boolean;
  settled: boolean;
  copiedKey: string | null;
  isCheckingPayment: boolean;
  isLaunchingMidtrans: boolean;
  isTracking: boolean;
  isMemberEmbedded: boolean;
  currentUser: AuthUser | null;
  onOrderCompletedGoToHistory?: () => void;
  onCopyOrderId: (id: string) => void;
  onResetForNewOrder: () => void;
  onPayWithMidtrans: (forceNew?: boolean) => void;
  onRefreshPaymentStatus: () => void;
  onTrackCreatedOrderNow: () => void;
  onNavigateStep: (view: GuestView) => void;
}

export default function OrderResultStep({
  createdOrder,
  trx,
  paymentMethod,
  isMidtransOrder,
  effectivePayStatus,
  hasMidtransLink,
  settled,
  copiedKey,
  isCheckingPayment,
  isLaunchingMidtrans,
  isTracking,
  isMemberEmbedded,
  currentUser,
  onOrderCompletedGoToHistory,
  onCopyOrderId,
  onResetForNewOrder,
  onPayWithMidtrans,
  onRefreshPaymentStatus,
  onTrackCreatedOrderNow,
  onNavigateStep,
}: OrderResultStepProps) {
  if (!createdOrder) {
    return (
      <div className="animate-enter bg-white border border-[#e2e8f0] rounded-xl p-6 text-center space-y-4 shadow-[var(--shadow-card)]">
        <Basket size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
        <div>
          <h2 className="text-base font-bold text-[#0f172a]">Belum ada pesanan baru</h2>
          <p className="text-xs text-[#64748b] mt-1">
            Silakan buat pesanan terlebih dahulu
            {!isMemberEmbedded ? ' atau lacak pesanan yang sudah ada.' : '.'}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigateStep('PILIH_LAYANAN')}
            className={BTN_PRIMARY}
          >
            <span>Pilih Layanan</span>
          </button>
          {!isMemberEmbedded && (
            <button
              type="button"
              onClick={() => onNavigateStep('LACAK')}
              className={BTN_SECONDARY}
            >
              <span>Lacak Pesanan</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-enter bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
      <StepContextHeader
        backLabel="Buat Pesanan Baru"
        onBack={onResetForNewOrder}
        title="Pesanan Berhasil Dibuat"
        description="Simpan ID pesanan di bawah dan selesaikan pembayaran sesuai metode yang dipilih."
        rightBadge={
          <span
            className={cn(
              'text-xs font-bold px-3 py-1 rounded-full',
              getOrderStatusMeta(createdOrder.status_pesanan).badgeClass
            )}
          >
            {getOrderStatusMeta(createdOrder.status_pesanan).label}
          </span>
        }
      />

      <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 w-fit text-xs font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-lg">
            <CheckCircle size={14} weight="bold" aria-hidden="true" />
            <span>ID Pesanan Resmi</span>
          </span>
          <p className="font-mono text-base sm:text-xl font-bold text-[#0f172a] tracking-tight break-all">
            {createdOrder.id_pesanan}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onCopyOrderId(createdOrder.id_pesanan)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 px-3.5 h-10 text-xs font-semibold text-[#0f172a] cursor-pointer active:scale-[0.98] shrink-0"
        >
          {copiedKey === 'order-hasil' ? (
            <>
              <Check size={14} weight="bold" className="text-emerald-600" aria-hidden="true" />
              <span className="text-emerald-700">Tersalin</span>
            </>
          ) : (
            <>
              <Copy size={14} weight="bold" className="text-[#1d56d8]" aria-hidden="true" />
              <span>Salin ID</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#e2e8f0] rounded-xl p-5 bg-[#f8fafc] text-xs sm:text-sm space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#e2e8f0]">
            <h2 className="font-bold text-[#0f172a] text-sm">Rincian Tagihan Resmi</h2>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                getPaymentStatusMeta(effectivePayStatus).badgeClass
              )}
            >
              {getPaymentStatusMeta(effectivePayStatus).label}
            </span>
          </div>

          <div className="flex justify-between gap-2">
            <span className="text-[#475569]">Jenis Cucian</span>
            <span className="font-semibold text-[#0f172a] text-right">
              {createdOrder.jenis_cucian} ({createdOrder.berat} kg)
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#475569]">Waktu Dibuat</span>
            <span className="font-medium text-[#0f172a] tabular-nums text-right">
              {formatDateTimeID(createdOrder.created_at)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#475569]">Biaya Logistik Kurir</span>
            <span className="font-semibold text-[#0f172a] tabular-nums">
              {formatRupiah(createdOrder.biaya_logistik)}
            </span>
          </div>
          {trx && (
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">ID Transaksi</span>
              <span className="font-mono text-[11px] font-semibold text-[#0f172a] break-all text-right">
                {trx.id_transaksi}
              </span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span className="text-[#475569]">Metode Pembayaran</span>
            <span className="font-semibold text-[#0f172a] text-right">
              {getPaymentMethodLabel(trx?.metode_pembayaran || paymentMethod)}
            </span>
          </div>
          {trx?.waktu_bayar && (
            <div className="flex justify-between gap-2">
              <span className="text-[#475569]">Waktu Lunas</span>
              <span className="font-medium text-emerald-700 tabular-nums text-right">
                {formatDateTimeID(trx.waktu_bayar)}
              </span>
            </div>
          )}
          <div className="flex justify-between items-center gap-2 pt-2.5 border-t border-[#e2e8f0]">
            <span className="font-bold text-[#0f172a]">Total Tagihan</span>
            <span className="font-extrabold text-[#1d56d8] text-lg tabular-nums">
              {formatRupiah(trx?.nominal || createdOrder.total_harga)}
            </span>
          </div>
        </div>

        {trx && isMidtransOrder ? (
          <div className="flex flex-col justify-between gap-4 border border-[#c7dafc] bg-[#eef4ff]/60 rounded-xl p-5">
            <div className="space-y-2">
              <h2 className="font-bold text-[#0f172a] text-base">
                Pembayaran Midtrans Online
              </h2>
              <p className="text-xs text-[#475569] leading-relaxed">
                {settled
                  ? 'Pembayaran Anda telah terverifikasi lunas oleh sistem.'
                  : isPaymentRetryable(effectivePayStatus)
                  ? 'Sesi pembayaran sebelumnya dibatalkan, ditolak, atau kedaluwarsa. Buat tautan pembayaran baru untuk melanjutkan.'
                  : 'Selesaikan pembayaran via QRIS, e-Wallet, atau Virtual Account melalui gateway Midtrans.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {!settled && isPaymentRetryable(effectivePayStatus) && (
                <button
                  type="button"
                  disabled={isLaunchingMidtrans}
                  onClick={() => onPayWithMidtrans(true)}
                  className={cn(BTN_PRIMARY, 'w-full')}
                >
                  {isLaunchingMidtrans ? (
                    <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CreditCard size={16} weight="bold" aria-hidden="true" />
                  )}
                  <span>
                    {isLaunchingMidtrans
                      ? 'Menyiapkan Pembayaran...'
                      : `Buat Ulang Pembayaran (${formatRupiah(trx.nominal)})`}
                  </span>
                </button>
              )}

              {!settled && !isPaymentRetryable(effectivePayStatus) && hasMidtransLink && (
                <button
                  type="button"
                  disabled={isLaunchingMidtrans}
                  onClick={() => onPayWithMidtrans(false)}
                  className={cn(BTN_PRIMARY, 'w-full')}
                >
                  {isLaunchingMidtrans ? (
                    <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CreditCard size={16} weight="bold" aria-hidden="true" />
                  )}
                  <span>
                    {isLaunchingMidtrans
                      ? 'Membuka Midtrans...'
                      : `Bayar via Midtrans (${formatRupiah(trx.nominal)})`}
                  </span>
                </button>
              )}

              {!settled && !isPaymentRetryable(effectivePayStatus) && !hasMidtransLink && (
                <button
                  type="button"
                  disabled={isLaunchingMidtrans}
                  onClick={() => onPayWithMidtrans(false)}
                  className={cn(BTN_PRIMARY, 'w-full')}
                >
                  {isLaunchingMidtrans ? (
                    <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CreditCard size={16} weight="bold" aria-hidden="true" />
                  )}
                  <span>
                    {isLaunchingMidtrans
                      ? 'Membuat Tautan...'
                      : `Buat Tautan & Bayar via Midtrans (${formatRupiah(trx.nominal)})`}
                  </span>
                </button>
              )}

              {trx.snap_url && !settled && !isPaymentRetryable(effectivePayStatus) && (
                <a
                  href={trx.snap_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(BTN_SECONDARY, 'w-full')}
                >
                  <span>Buka Tautan Midtrans di Tab Baru</span>
                  <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                </a>
              )}

              <button
                type="button"
                disabled={isCheckingPayment}
                onClick={onRefreshPaymentStatus}
                className={cn(BTN_SECONDARY, 'w-full')}
              >
                {isCheckingPayment ? (
                  <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
                )}
                <span>Cek &amp; Sinkronkan Status</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                <Money size={18} weight="fill" className="text-emerald-700" aria-hidden="true" />
                <span>Pesanan Tunai / COD Tercatat</span>
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Total tagihan{' '}
                <strong className="tabular-nums">
                  {formatRupiah(trx?.nominal || createdOrder.total_harga)}
                </strong>{' '}
                dibayarkan secara tunai dan dikonfirmasi oleh kasir outlet atau kurir saat serah terima.
              </p>
            </div>

            <button
              type="button"
              disabled={isCheckingPayment}
              onClick={onRefreshPaymentStatus}
              className={cn(BTN_SECONDARY, 'w-full')}
            >
              {isCheckingPayment ? (
                <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
              ) : (
                <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
              )}
              <span>Cek Status Pembayaran</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#e2e8f0]">
        <button
          type="button"
          onClick={onResetForNewOrder}
          className={BTN_SECONDARY}
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
          <span>Buat Pesanan Baru</span>
        </button>

        {isMemberEmbedded && onOrderCompletedGoToHistory ? (
          <button
            type="button"
            onClick={onOrderCompletedGoToHistory}
            className={BTN_PRIMARY}
          >
            <Receipt size={16} weight="bold" aria-hidden="true" />
            <span>Lihat di Riwayat Member</span>
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </button>
        ) : currentUser?.role === 'user' ? (
          <Link href="/member?tab=riwayat" className={BTN_PRIMARY}>
            <Receipt size={16} weight="bold" aria-hidden="true" />
            <span>Lihat di Riwayat Member</span>
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            disabled={isTracking}
            onClick={onTrackCreatedOrderNow}
            className={BTN_PRIMARY}
          >
            {isTracking ? (
              <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
            ) : (
              <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
            )}
            <span>Lacak Pesanan Ini</span>
          </button>
        )}
      </div>
    </div>
  );
}
