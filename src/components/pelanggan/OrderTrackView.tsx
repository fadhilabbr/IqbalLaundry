'use client';

import React from 'react';
import { UseFormReturn } from 'react-hook-form';
import {
  ArrowCounterClockwise,
  Check,
  CircleNotch,
  CreditCard,
  MagnifyingGlass,
  Plus,
  WarningCircle,
} from '@phosphor-icons/react';
import { StepContextHeader } from './OrderStepChrome';
import { formatDateTimeID, formatRupiah } from '@/lib/format';
import {
  getOrderStatusMeta,
  getPaymentStatusMeta,
  isPaymentRetryable,
  isPaymentSettled,
} from '@/lib/status';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_BASE, cn } from '@/lib/ui';
import { GuestTrackFormValues } from '@/lib/validations';
import { TrackPesananResponse } from '@/types';

interface OrderTrackViewProps {
  trackForm: UseFormReturn<GuestTrackFormValues>;
  isTracking: boolean;
  isPayingTracked: boolean;
  isRefreshingTracked: boolean;
  trackError: string | null;
  trackedOrder: TrackPesananResponse | null;
  onSubmitTrack: (data: GuestTrackFormValues) => void;
  onPayTrackedOrder: () => void;
  onRefreshTrackedOrder: () => void;
  onClearTrackedOrder: () => void;
  onBackToDashboard: () => void;
  onGoToCreateOrder: () => void;
}

export default function OrderTrackView({
  trackForm,
  isTracking,
  isPayingTracked,
  isRefreshingTracked,
  trackError,
  trackedOrder,
  onSubmitTrack,
  onPayTrackedOrder,
  onRefreshTrackedOrder,
  onClearTrackedOrder,
  onBackToDashboard,
  onGoToCreateOrder,
}: OrderTrackViewProps) {
  'use no memo';

  const { errors } = trackForm.formState;

  if (!trackedOrder) {
    return (
      <div className="animate-enter bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-6 max-w-2xl">
        <StepContextHeader
          backLabel="Kembali ke Beranda"
          onBack={onBackToDashboard}
          title="Lacak Status Pesanan"
          description="Masukkan ID Pesanan dan Nomor WhatsApp pemesan untuk memeriksa status cucian."
        />

        {trackError && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-900 rounded-lg p-3.5 text-xs font-semibold flex items-center gap-2.5"
          >
            <WarningCircle size={18} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
            <span>{trackError}</span>
          </div>
        )}

        <form
          onSubmit={trackForm.handleSubmit(onSubmitTrack)}
          noValidate
          className="flex flex-col gap-4"
        >
          <div>
            <label
              htmlFor="track-id-pesanan"
              className="block text-xs font-bold text-[#0f172a] mb-1.5"
            >
              ID Pesanan (UUID)
            </label>
            <input
              id="track-id-pesanan"
              type="text"
              disabled={isTracking}
              {...trackForm.register('id_pesanan')}
              placeholder="Contoh: b1fa6f91-a8cf-4f91-8d07-28d095be9eb2"
              className={cn(
                INPUT_BASE,
                'font-mono text-xs',
                errors.id_pesanan
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#cbd5e1] focus:border-[#1d56d8]'
              )}
            />
            {errors.id_pesanan && (
              <p className="text-xs text-red-600 mt-1.5 font-medium">
                {errors.id_pesanan.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="track-no-telp"
              className="block text-xs font-bold text-[#0f172a] mb-1.5"
            >
              Nomor WhatsApp Pemesan
            </label>
            <input
              id="track-no-telp"
              type="tel"
              disabled={isTracking}
              {...trackForm.register('no_telp')}
              placeholder="081234567899"
              className={cn(
                INPUT_BASE,
                'tabular-nums',
                errors.no_telp
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#cbd5e1] focus:border-[#1d56d8]'
              )}
            />
            {errors.no_telp && (
              <p className="text-xs text-red-600 mt-1.5 font-medium">
                {errors.no_telp.message}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onGoToCreateOrder}
              className={BTN_SECONDARY}
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              <span>Buat Pesanan Baru</span>
            </button>
            <button type="submit" disabled={isTracking} className={BTN_PRIMARY}>
              {isTracking ? (
                <>
                  <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                  <span>Mencari Pesanan...</span>
                </>
              ) : (
                <>
                  <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
                  <span>Lacak Pesanan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="animate-enter bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-6">
      <StepContextHeader
        backLabel="Cari Pesanan Lain"
        onBack={onClearTrackedOrder}
        title="Hasil Pelacakan Pesanan"
        description={`${trackedOrder.jenis_cucian} · ${trackedOrder.berat} kg · Total ${formatRupiah(
          trackedOrder.total_harga
        )}`}
        rightBadge={
          <span
            className={cn(
              'text-xs px-3 py-1 rounded-full font-semibold',
              getOrderStatusMeta(trackedOrder.status_pesanan).badgeClass
            )}
          >
            {getOrderStatusMeta(trackedOrder.status_pesanan).label}
          </span>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
          <span className="text-[#64748b] block font-medium">ID Pesanan</span>
          <span className="font-mono font-bold text-[#0f172a] mt-1 block break-all">
            {trackedOrder.id_pesanan}
          </span>
        </div>
        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
          <span className="text-[#64748b] block font-medium">Pemesan (Privasi)</span>
          <span className="font-bold text-[#0f172a] mt-1 block">
            {trackedOrder.nama_pelanggan_disamarkan}
          </span>
          <span className="text-[#64748b] tabular-nums">
            {trackedOrder.no_telp_disamarkan}
          </span>
        </div>
        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
          <span className="text-[#64748b] block font-medium">Total Tagihan</span>
          <span className="font-extrabold text-[#1d56d8] text-lg mt-1 block tabular-nums">
            {formatRupiah(trackedOrder.total_harga)}
          </span>
        </div>
        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
          <span className="text-[#64748b] block font-medium">Status Pembayaran</span>
          <span
            className={cn(
              'inline-flex items-center mt-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full',
              getPaymentStatusMeta(trackedOrder.status_pembayaran).badgeClass
            )}
          >
            {getPaymentStatusMeta(trackedOrder.status_pembayaran).label}
          </span>
        </div>
      </div>

      {!isPaymentSettled(trackedOrder.status_pembayaran) &&
        trackedOrder.status_pesanan !== 'dibatalkan' &&
        trackedOrder.status_pesanan !== 'selesai' && (
          <div className="border border-[#c7dafc] bg-[#eef4ff]/60 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#0f172a]">
                {isPaymentRetryable(trackedOrder.status_pembayaran)
                  ? 'Pembayaran Sebelumnya Belum Selesai'
                  : 'Selesaikan Pembayaran Online'}
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                {isPaymentRetryable(trackedOrder.status_pembayaran)
                  ? 'Anda dapat membuat ulang tautan pembayaran Midtrans atau segarkan status jika sudah membayar di kasir.'
                  : 'Bayar langsung via QRIS, e-Wallet, atau Virtual Account melalui Midtrans Snap, atau segarkan status terbaru.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isPayingTracked}
                onClick={onPayTrackedOrder}
                className={BTN_PRIMARY}
              >
                {isPayingTracked ? (
                  <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                ) : (
                  <CreditCard size={16} weight="bold" aria-hidden="true" />
                )}
                <span>
                  {isPayingTracked
                    ? 'Memproses...'
                    : isPaymentRetryable(trackedOrder.status_pembayaran)
                    ? 'Buat Ulang Pembayaran'
                    : 'Bayar Online (Midtrans)'}
                </span>
              </button>
              <button
                type="button"
                disabled={isRefreshingTracked}
                onClick={onRefreshTrackedOrder}
                className={BTN_SECONDARY}
              >
                {isRefreshingTracked ? (
                  <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowCounterClockwise size={16} weight="bold" aria-hidden="true" />
                )}
                <span>Segarkan Status</span>
              </button>
            </div>
          </div>
        )}

      <div className="border border-[#e2e8f0] rounded-xl p-5 bg-[#f8fafc]">
        <h2 className="font-bold text-[#0f172a] text-sm mb-5">
          Riwayat Progres Cucian
        </h2>
        <ol className="relative space-y-0">
          {trackedOrder.riwayat_status.map((step, index) => {
            const meta = getOrderStatusMeta(step.status);
            const isLast = index === trackedOrder.riwayat_status.length - 1;
            const isActiveStep = step.status === trackedOrder.status_pesanan;
            return (
              <li key={`${step.status}-${index}`} className="relative flex gap-4 pb-5 last:pb-0">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute left-[13px] top-7 bottom-0 w-0.5',
                      step.selesai ? 'bg-emerald-500' : 'bg-[#e2e8f0]'
                    )}
                  />
                )}
                <span
                  className={cn(
                    'relative z-10 size-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 tabular-nums',
                    step.selesai && 'bg-emerald-600 text-white',
                    !step.selesai && isActiveStep && 'bg-[#1d56d8] text-white',
                    !step.selesai && !isActiveStep && 'bg-white border-2 border-[#cbd5e1] text-[#64748b]'
                  )}
                >
                  {step.selesai ? <Check size={14} weight="bold" aria-hidden="true" /> : index + 1}
                </span>

                <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-1 pt-0.5 bg-white border border-[#e2e8f0] rounded-xl px-4 py-2.5">
                  <span
                    className={cn(
                      'text-xs sm:text-sm font-bold',
                      step.selesai || isActiveStep ? 'text-[#0f172a]' : 'text-[#64748b]'
                    )}
                  >
                    {meta.label}
                  </span>
                  <span className="text-xs text-[#64748b] tabular-nums">
                    {step.waktu ? formatDateTimeID(step.waktu) : 'Menunggu giliran'}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
