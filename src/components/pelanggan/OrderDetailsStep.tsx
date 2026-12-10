'use client';

import React from 'react';
import { UseFormReturn } from 'react-hook-form';
import {
  ArrowLeft,
  ArrowRight,
  Basket,
  Check,
  CreditCard,
  Money,
  Ticket,
} from '@phosphor-icons/react';
import { OrderProgressStepper, StepContextHeader } from './OrderStepChrome';
import { formatRupiah } from '@/lib/format';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_BASE, cn } from '@/lib/ui';
import { OrderDetailsFormValues } from '@/lib/validations';
import { AuthUser, GuestView, Layanan, Voucher } from '@/types';

interface OrderDetailsStepProps {
  currentUser: AuthUser | null;
  services: Layanan[];
  activeService: Layanan | null;
  vouchers: Voucher[];
  selectedVoucherId: string;
  preselectedVoucherId: string;
  paymentMethod: 'midtrans_online' | 'tunai_cod';
  safeWeight: number;
  estimatedServiceSubtotal: number;
  voucherDiscount: number;
  estimatedNetBeforeLogistics: number;
  detailsForm: UseFormReturn<OrderDetailsFormValues>;
  onSelectServiceObj: (service: Layanan) => void;
  onVoucherChange: (voucherId: string) => void;
  onPaymentMethodChange: (method: 'midtrans_online' | 'tunai_cod') => void;
  onBack: () => void;
  onValidSubmit: () => void;
  onInvalidSubmit: () => void;
  onNavigateStep: (view: GuestView) => void;
}

export default function OrderDetailsStep({
  currentUser,
  services,
  activeService,
  vouchers,
  selectedVoucherId,
  preselectedVoucherId,
  paymentMethod,
  safeWeight,
  estimatedServiceSubtotal,
  voucherDiscount,
  estimatedNetBeforeLogistics,
  detailsForm,
  onSelectServiceObj,
  onVoucherChange,
  onPaymentMethodChange,
  onBack,
  onValidSubmit,
  onInvalidSubmit,
  onNavigateStep,
}: OrderDetailsStepProps) {
  'use no memo';

  const { errors } = detailsForm.formState;

  return (
    <div className="animate-enter bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
      <StepContextHeader
        backLabel="Kembali ke Pilih Layanan"
        onBack={onBack}
        title="Data Pemesan & Cucian"
        description="Isi nama, WhatsApp aktif, rincian cucian, serta pilih metode pembayaran."
      />

      <OrderProgressStepper currentView="PESAN" onNavigate={onNavigateStep} />

      {services.length > 0 && (
        <div className="bg-[#eef4ff]/70 border border-[#c7dafc] rounded-lg p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="size-8 rounded-lg bg-[#1d56d8] text-white flex items-center justify-center shrink-0">
              <Basket size={16} weight="bold" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-[#1d56d8] block">
                Layanan Terpilih
              </span>
              <p className="text-xs sm:text-sm font-bold text-[#0f172a] truncate tabular-nums">
                {activeService?.jenis_layanan} · {formatRupiah(activeService?.tarif)}/kg
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="guest-service-switch"
              className="text-[11px] font-semibold text-[#475569] whitespace-nowrap"
            >
              Ganti paket:
            </label>
            <select
              id="guest-service-switch"
              value={activeService?.id_layanan ?? ''}
              onChange={(e) => {
                const next = services.find((s) => s.id_layanan === e.target.value);
                if (next) onSelectServiceObj(next);
              }}
              className="bg-white border border-[#c7dafc] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0f172a] cursor-pointer"
            >
              {services.map((srv) => (
                <option key={srv.id_layanan} value={srv.id_layanan}>
                  {srv.jenis_layanan} ({formatRupiah(srv.tarif)}/kg)
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={detailsForm.handleSubmit(onValidSubmit, onInvalidSubmit)}
          noValidate
          className="lg:col-span-2 flex flex-col gap-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="guest-customer-name"
                className="block text-xs font-bold text-[#0f172a] mb-1.5"
              >
                Nama Pemesan
              </label>
              <input
                id="guest-customer-name"
                type="text"
                {...detailsForm.register('nama_pemesan')}
                placeholder="Contoh: Dian Pratama"
                className={cn(
                  INPUT_BASE,
                  errors.nama_pemesan
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                )}
              />
              {errors.nama_pemesan && (
                <p className="text-xs text-red-600 mt-1.5 font-medium">
                  {errors.nama_pemesan.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="guest-phone"
                className="block text-xs font-bold text-[#0f172a] mb-1.5"
              >
                Nomor WhatsApp Aktif
              </label>
              <input
                id="guest-phone"
                type="tel"
                {...detailsForm.register('no_telp')}
                placeholder="081234567890"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="guest-jenis-cucian"
                className="block text-xs font-bold text-[#0f172a] mb-1.5"
              >
                Jenis Cucian / Keterangan Barang
              </label>
              <input
                id="guest-jenis-cucian"
                type="text"
                {...detailsForm.register('jenis_cucian')}
                placeholder="Misal: Pakaian Sehari-hari"
                className={cn(
                  INPUT_BASE,
                  errors.jenis_cucian
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                )}
              />
              {errors.jenis_cucian && (
                <p className="text-xs text-red-600 mt-1.5 font-medium">
                  {errors.jenis_cucian.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="guest-weight"
                className="block text-xs font-bold text-[#0f172a] mb-1.5"
              >
                Perkiraan Berat (kg)
              </label>
              <input
                id="guest-weight"
                type="number"
                min={0.5}
                step={0.5}
                {...detailsForm.register('berat_perkiraan', { valueAsNumber: true })}
                className={cn(
                  INPUT_BASE,
                  'font-bold tabular-nums',
                  errors.berat_perkiraan
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                )}
              />
              {errors.berat_perkiraan && (
                <p className="text-xs text-red-600 mt-1.5 font-medium">
                  {errors.berat_perkiraan.message}
                </p>
              )}
            </div>
          </div>

          {currentUser?.role === 'user' && vouchers.length > 0 && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="guest-voucher"
                  className="block text-xs font-bold text-[#0f172a]"
                >
                  Gunakan Voucher Promo Member (Opsional)
                </label>
                {preselectedVoucherId && selectedVoucherId === preselectedVoucherId && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    <Check size={12} weight="bold" aria-hidden="true" />
                    <span>Voucher terpilih dari Portal Member</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Ticket size={18} weight="fill" className="text-[#1d56d8] shrink-0" aria-hidden="true" />
                <select
                  id="guest-voucher"
                  value={selectedVoucherId}
                  onChange={(e) => onVoucherChange(e.target.value)}
                  className={cn(INPUT_BASE, 'cursor-pointer border-[#cbd5e1] focus:border-[#1d56d8]')}
                >
                  <option value="">Tanpa voucher</option>
                  {vouchers.map((v) => (
                    <option key={v.id_voucher} value={v.id_voucher}>
                      {v.kode} — Potongan {formatRupiah(v.nilai_diskon)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <span className="block text-xs font-bold text-[#0f172a] mb-2">
              Metode Pembayaran
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onPaymentMethodChange('midtrans_online')}
                className={cn(
                  'text-left border rounded-xl p-4 transition duration-150 ease-out cursor-pointer flex items-start justify-between gap-3 active:scale-[0.98]',
                  paymentMethod === 'midtrans_online'
                    ? 'border-[#1d56d8] bg-[#eef4ff]/70'
                    : 'border-[#e2e8f0] bg-[#f8fafc] hover:bg-white'
                )}
              >
                <div className="flex items-start gap-3">
                  <CreditCard size={18} weight="bold" className="text-[#1d56d8] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-[#0f172a]">Midtrans Online</p>
                    <p className="text-[11px] text-[#64748b] mt-0.5">
                      QRIS, e-Wallet, atau Virtual Account otomatis.
                    </p>
                  </div>
                </div>
                {paymentMethod === 'midtrans_online' && (
                  <span className="size-5 rounded-full bg-[#1d56d8] text-white flex items-center justify-center shrink-0">
                    <Check size={14} weight="bold" aria-hidden="true" />
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onPaymentMethodChange('tunai_cod')}
                className={cn(
                  'text-left border rounded-xl p-4 transition duration-150 ease-out cursor-pointer flex items-start justify-between gap-3 active:scale-[0.98]',
                  paymentMethod === 'tunai_cod'
                    ? 'border-[#1d56d8] bg-[#eef4ff]/70'
                    : 'border-[#e2e8f0] bg-[#f8fafc] hover:bg-white'
                )}
              >
                <div className="flex items-start gap-3">
                  <Money size={18} weight="bold" className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-[#0f172a]">Tunai / COD</p>
                    <p className="text-[11px] text-[#64748b] mt-0.5">
                      Pembayaran tunai dikonfirmasi oleh kasir / kurir.
                    </p>
                  </div>
                </div>
                {paymentMethod === 'tunai_cod' && (
                  <span className="size-5 rounded-full bg-[#1d56d8] text-white flex items-center justify-center shrink-0">
                    <Check size={14} weight="bold" aria-hidden="true" />
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#e2e8f0]">
            <button type="button" onClick={onBack} className={BTN_SECONDARY}>
              <ArrowLeft size={16} weight="bold" aria-hidden="true" />
              <span>Kembali ke Pilih Layanan</span>
            </button>
            <button type="submit" className={BTN_PRIMARY}>
              <span>Alamat & Google Maps</span>
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </form>

        <aside className="lg:sticky lg:top-6 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-5 flex flex-col gap-4">
          <h2 className="font-bold text-[#0f172a] text-sm border-b border-[#e2e8f0] pb-2.5">
            Ringkasan Estimasi Biaya
          </h2>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="flex justify-between items-start gap-2">
              <span className="text-[#475569] tabular-nums">
                {activeService?.jenis_layanan || 'Layanan'} ({safeWeight} kg)
              </span>
              <span className="font-semibold text-[#0f172a] tabular-nums shrink-0">
                {formatRupiah(estimatedServiceSubtotal)}
              </span>
            </div>
            {voucherDiscount > 0 && (
              <div className="flex justify-between items-start gap-2">
                <span className="text-[#475569]">Diskon Voucher</span>
                <span className="font-semibold text-emerald-700 tabular-nums shrink-0">
                  -{formatRupiah(voucherDiscount)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-start gap-2">
              <span className="text-[#475569]">Biaya Logistik</span>
              <span className="text-xs font-medium text-[#64748b] text-right">
                Dihitung server
              </span>
            </div>
            <div className="border-t border-[#e2e8f0] pt-3 flex justify-between items-center gap-2">
              <span className="font-bold text-[#0f172a]">Estimasi Layanan</span>
              <span className="font-extrabold text-[#1d56d8] text-xl tabular-nums">
                {formatRupiah(estimatedNetBeforeLogistics)}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-[#64748b] leading-relaxed">
            Total resmi beserta biaya logistik ditampilkan langsung setelah pesanan dibuat.
          </p>
        </aside>
      </div>
    </div>
  );
}
