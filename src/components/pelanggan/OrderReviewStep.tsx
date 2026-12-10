'use client';

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CircleNotch,
  WarningCircle,
} from '@phosphor-icons/react';
import { OrderProgressStepper, StepContextHeader } from './OrderStepChrome';
import { formatRupiah } from '@/lib/format';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/lib/ui';
import { GuestView, Layanan, Voucher } from '@/types';

interface OrderReviewStepProps {
  activeService: Layanan | null;
  watchedJenisCucian: string;
  safeWeight: number;
  selectedVoucher: Voucher | null;
  paymentMethod: 'midtrans_online' | 'tunai_cod';
  estimatedNetBeforeLogistics: number;
  watchedCustomerName: string;
  watchedPhone: string;
  watchedAddress: string;
  orderSubmitError: string | null;
  isCreatingOrder: boolean;
  onBack: () => void;
  onConfirmCreate: () => void;
  onNavigateStep: (view: GuestView) => void;
}

export default function OrderReviewStep({
  activeService,
  watchedJenisCucian,
  safeWeight,
  selectedVoucher,
  paymentMethod,
  estimatedNetBeforeLogistics,
  watchedCustomerName,
  watchedPhone,
  watchedAddress,
  orderSubmitError,
  isCreatingOrder,
  onBack,
  onConfirmCreate,
  onNavigateStep,
}: OrderReviewStepProps) {
  return (
    <div className="animate-enter bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
      <StepContextHeader
        backLabel="Ubah Alamat / Titik Peta"
        onBack={onBack}
        title="Konfirmasi Pembuatan Pesanan"
        description="Periksa seluruh rincian sebelum mengirim pesanan ke outlet Iqbal Laundry."
      />

      <OrderProgressStepper currentView="KONFIRMASI" onNavigate={onNavigateStep} />

      {orderSubmitError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-900 rounded-lg p-3.5 text-xs font-semibold flex items-center gap-2.5"
        >
          <WarningCircle size={18} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
          <span>{orderSubmitError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-[#e2e8f0] rounded-xl p-5 bg-[#f8fafc] space-y-3 text-xs sm:text-sm">
          <h2 className="font-bold text-[#0f172a] text-base mb-2">
            Rincian Layanan & Cucian
          </h2>
          <div className="flex justify-between gap-3 py-1.5 border-b border-[#e2e8f0]">
            <span className="text-[#475569]">Layanan</span>
            <span className="font-semibold text-[#0f172a] text-right">
              {activeService?.jenis_layanan || '-'}
            </span>
          </div>
          <div className="flex justify-between gap-3 py-1.5 border-b border-[#e2e8f0]">
            <span className="text-[#475569]">Jenis Cucian</span>
            <span className="font-semibold text-[#0f172a] text-right">
              {watchedJenisCucian || '-'}
            </span>
          </div>
          <div className="flex justify-between gap-3 py-1.5 border-b border-[#e2e8f0]">
            <span className="text-[#475569]">Perkiraan Berat</span>
            <span className="font-semibold text-[#0f172a] tabular-nums">
              {safeWeight} kg
            </span>
          </div>
          <div className="flex justify-between gap-3 py-1.5 border-b border-[#e2e8f0]">
            <span className="text-[#475569]">Voucher Promo</span>
            <span className="font-semibold text-emerald-700 tabular-nums">
              {selectedVoucher
                ? `${selectedVoucher.kode} (-${formatRupiah(selectedVoucher.nilai_diskon)})`
                : 'Tidak ada'}
            </span>
          </div>
          <div className="flex justify-between gap-3 py-1.5">
            <span className="text-[#475569]">Metode Bayar</span>
            <span className="font-semibold text-[#0f172a]">
              {paymentMethod === 'midtrans_online' ? 'Midtrans Online' : 'Tunai / COD'}
            </span>
          </div>
        </div>

        <div className="border border-[#c7dafc] bg-[#eef4ff]/60 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            <span className="text-xs font-bold text-[#1d56d8]">
              Estimasi Biaya Layanan
            </span>
            <p className="text-3xl font-extrabold text-[#1d56d8] mt-1 tabular-nums">
              {formatRupiah(estimatedNetBeforeLogistics)}
            </p>
            <p className="text-[11px] text-[#64748b] mt-1">
              + Biaya logistik dihitung otomatis oleh server saat pesanan dibuat.
            </p>

            <dl className="mt-4 space-y-2 text-xs text-[#475569]">
              <div className="flex justify-between gap-3">
                <dt>Pelanggan</dt>
                <dd className="font-semibold text-[#0f172a] text-right">{watchedCustomerName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>WhatsApp</dt>
                <dd className="font-semibold text-[#0f172a] tabular-nums text-right">
                  {watchedPhone}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="shrink-0">Alamat Jemput</dt>
                <dd className="font-semibold text-[#0f172a] text-right">{watchedAddress}</dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={isCreatingOrder}
              onClick={onConfirmCreate}
              className={BTN_PRIMARY}
            >
              {isCreatingOrder ? (
                <>
                  <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                  <span>Mengirim Pesanan...</span>
                </>
              ) : (
                <>
                  <span>Konfirmasi & Buat Pesanan</span>
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isCreatingOrder}
              onClick={onBack}
              className={BTN_SECONDARY}
            >
              <ArrowLeft size={14} weight="bold" aria-hidden="true" />
              <span>Ubah Alamat / Titik Peta</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
