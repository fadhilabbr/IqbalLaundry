'use client';

import React from 'react';
import {
  ArrowCounterClockwise,
  ArrowRight,
  Basket,
  Check,
  Info,
  MagnifyingGlass,
  WarningCircle,
} from '@phosphor-icons/react';
import { OrderProgressStepper, StepContextHeader } from './OrderStepChrome';
import { formatRupiah } from '@/lib/format';
import { BTN_PRIMARY, cn } from '@/lib/ui';
import { GuestView, Layanan } from '@/types';

interface OrderServiceStepProps {
  isMemberEmbedded: boolean;
  services: Layanan[];
  servicesLoading: boolean;
  servicesError: string | null;
  activeService: Layanan | null;
  onBackToDashboard: () => void;
  onGoToTrack: () => void;
  onLoadServices: () => void;
  onSelectService: (service: Layanan) => void;
  onOpenTerms: () => void;
  onProceed: () => void;
  onNavigateStep: (view: GuestView) => void;
}

export default function OrderServiceStep({
  isMemberEmbedded,
  services,
  servicesLoading,
  servicesError,
  activeService,
  onBackToDashboard,
  onGoToTrack,
  onLoadServices,
  onSelectService,
  onOpenTerms,
  onProceed,
  onNavigateStep,
}: OrderServiceStepProps) {
  return (
    <div className="animate-enter flex flex-col gap-5">
      <div className="bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 flex flex-col gap-5 shadow-[var(--shadow-card)]">
        {isMemberEmbedded ? (
          <div className="pb-4 border-b border-[#e2e8f0]">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0f172a] leading-tight">
              Pilih Layanan Laundry
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1 max-w-[65ch] leading-relaxed">
              Layanan antar-jemput kurir dengan penimbangan transparan dan bukti foto serah terima.
            </p>
          </div>
        ) : (
          <StepContextHeader
            backLabel="Kembali ke Beranda"
            onBack={onBackToDashboard}
            title="Pilih Layanan Laundry"
            description="Layanan antar-jemput kurir dengan penimbangan transparan dan bukti foto serah terima."
            rightBadge={
              <button
                type="button"
                onClick={onGoToTrack}
                className="inline-flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] hover:border-[#1d56d8] hover:bg-[#eef4ff] px-3 py-1.5 text-xs font-semibold text-[#475569] transition duration-150 ease-out cursor-pointer active:scale-[0.98]"
              >
                <MagnifyingGlass size={14} weight="bold" className="text-[#1d56d8] shrink-0" aria-hidden="true" />
                <span>Sudah punya ID?</span>
                <span className="text-[#1d56d8] font-bold">Lacak Status →</span>
              </button>
            }
          />
        )}

        <OrderProgressStepper currentView="PILIH_LAYANAN" onNavigate={onNavigateStep} />

        {servicesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="border border-[#e2e8f0] bg-[#f8fafc] rounded-xl p-5 min-h-[140px] animate-pulse flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="h-5 w-2/3 bg-slate-200 rounded" />
                  <div className="h-3.5 w-1/2 bg-slate-200/70 rounded" />
                </div>
                <div className="h-6 w-1/3 bg-slate-200 rounded mt-4" />
              </div>
            ))}
          </div>
        ) : servicesError ? (
          <div className="border border-red-200 bg-red-50 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <WarningCircle size={18} weight="fill" className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-red-900">Gagal memuat layanan</p>
                <p className="text-xs text-red-700 mt-0.5">{servicesError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLoadServices}
              className="inline-flex items-center justify-center gap-1.5 bg-white border border-red-200 hover:bg-red-100 text-red-800 text-xs font-semibold px-4 h-9 rounded-lg cursor-pointer shrink-0"
            >
              <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : services.length === 0 ? (
          <div className="border border-dashed border-[#cbd5e1] bg-[#f8fafc] rounded-xl p-8 text-center space-y-1.5">
            <Basket size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-[#0f172a]">Belum ada layanan tersedia</p>
            <p className="text-xs text-[#64748b]">
              Layanan baru akan tampil di sini setelah ditambahkan oleh admin outlet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((srv) => {
              const isSelected = activeService?.id_layanan === srv.id_layanan;
              return (
                <button
                  key={srv.id_layanan}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectService(srv)}
                  className={cn(
                    'w-full text-left group border rounded-xl p-5 cursor-pointer transition duration-150 ease-out flex flex-col justify-between min-h-[140px] active:scale-[0.98]',
                    isSelected
                      ? 'border-[#1d56d8] bg-[#eef4ff]/60'
                      : 'border-[#e2e8f0] bg-[#f8fafc] hover:border-[#1d56d8] hover:bg-white'
                  )}
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div>
                      <p className="font-bold text-[#0f172a] text-base leading-snug">
                        {srv.jenis_layanan}
                      </p>
                      <p className="text-xs text-[#64748b] mt-1">
                        Termasuk jemput & antar kurir
                      </p>
                    </div>
                    {isSelected && (
                      <span className="size-6 rounded-full bg-[#1d56d8] text-white flex items-center justify-center shrink-0">
                        <Check size={14} weight="bold" aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3.5 mt-4 border-t border-[#e2e8f0] w-full">
                    <p className="font-extrabold text-[#1d56d8] text-lg sm:text-xl tabular-nums">
                      {formatRupiah(srv.tarif)}
                      <span className="text-xs font-medium text-[#64748b]">/kg</span>
                    </p>
                    <span
                      className={cn(
                        'text-xs transition-colors',
                        isSelected
                          ? 'font-semibold text-[#1d56d8]'
                          : 'font-medium text-[#64748b] group-hover:text-[#0f172a]'
                      )}
                    >
                      {isSelected ? 'Dipilih' : 'Pilih'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#e2e8f0]">
          <button
            type="button"
            onClick={onOpenTerms}
            className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#64748b] hover:text-[#0f172a] hover:bg-[#f8fafc] transition duration-150 ease-out cursor-pointer"
          >
            <Info size={16} weight="bold" className="shrink-0" aria-hidden="true" />
            <span>Ketentuan Layanan & Penimbangan</span>
          </button>
          <button
            type="button"
            disabled={!activeService || servicesLoading}
            onClick={onProceed}
            className={BTN_PRIMARY}
          >
            <span>Lanjutkan Pesanan</span>
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
