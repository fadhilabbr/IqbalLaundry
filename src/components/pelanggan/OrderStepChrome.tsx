'use client';

import React from 'react';
import { ArrowLeft, Check, X } from '@phosphor-icons/react';
import { BTN_SECONDARY, cn } from '@/lib/ui';
import { GuestView } from '@/types';

interface StepContextHeaderProps {
  backLabel: string;
  onBack: () => void;
  title: string;
  description?: string;
  rightBadge?: React.ReactNode;
}

export function StepContextHeader({
  backLabel,
  onBack,
  title,
  description,
  rightBadge,
}: StepContextHeaderProps) {
  return (
    <div className="flex flex-col gap-2.5 pb-4 border-b border-[#e2e8f0]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0f172a] py-1 px-2 -ml-2 rounded-lg hover:bg-[#f8fafc] transition duration-150 ease-out cursor-pointer active:scale-[0.98]"
        >
          <ArrowLeft size={14} weight="bold" className="shrink-0" aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        {rightBadge}
      </div>

      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0f172a] leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-xs sm:text-sm text-[#475569] mt-1 max-w-[65ch] leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

const ORDER_STEPS: Array<{
  view: Extract<GuestView, 'PILIH_LAYANAN' | 'PESAN' | 'ALAMAT' | 'KONFIRMASI' | 'HASIL'>;
  label: string;
}> = [
  { view: 'PILIH_LAYANAN', label: 'Layanan' },
  { view: 'PESAN', label: 'Detail' },
  { view: 'ALAMAT', label: 'Alamat' },
  { view: 'KONFIRMASI', label: 'Review' },
  { view: 'HASIL', label: 'Bayar' },
];

export function OrderProgressStepper({
  currentView,
  onNavigate,
}: {
  currentView: GuestView;
  onNavigate: (view: GuestView) => void;
}) {
  const activeIdx = ORDER_STEPS.findIndex((s) => s.view === currentView);
  if (activeIdx < 0) return null;

  const isFinished = currentView === 'HASIL';

  return (
    <nav
      aria-label="Tahap pemesanan"
      className="bg-[#f8fafc] border border-[#e2e8f0] rounded-lg px-2.5 sm:px-3.5 py-2"
    >
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {ORDER_STEPS.map((step, idx) => {
          const isCompleted = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          const canJumpBack = isCompleted && !isFinished;

          const badge = (
            <span
              className={cn(
                'size-5 rounded-full text-[11px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums',
                isCompleted && 'bg-emerald-600 text-white',
                isCurrent && 'bg-[#1d56d8] text-white',
                !isCompleted && !isCurrent && 'bg-white border border-[#cbd5e1] text-[#64748b]'
              )}
            >
              {isCompleted ? <Check size={12} weight="bold" aria-hidden="true" /> : idx + 1}
            </span>
          );

          const labelEl = (
            <span
              className={cn(
                'text-[11px] sm:text-xs font-semibold truncate',
                isCurrent && 'text-[#1d56d8] font-bold',
                isCompleted && !isCurrent && 'text-[#0f172a]',
                !isCompleted && !isCurrent && 'text-[#64748b]'
              )}
            >
              {step.label}
            </span>
          );

          return (
            <li key={step.view} className="min-w-0">
              {canJumpBack ? (
                <button
                  type="button"
                  onClick={() => onNavigate(step.view)}
                  className="w-full flex items-center gap-1.5 sm:gap-2 py-1 px-1.5 rounded-md hover:bg-white transition cursor-pointer text-left"
                >
                  {badge}
                  {labelEl}
                </button>
              ) : (
                <div
                  aria-current={isCurrent ? 'step' : undefined}
                  className="flex items-center gap-1.5 sm:gap-2 py-1 px-1.5"
                >
                  {badge}
                  {labelEl}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TermsModal({ isOpen, onClose }: TermsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-[#0f172a]/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-terms-title"
        className="animate-enter bg-white rounded-xl max-w-2xl w-full p-5 sm:p-6 shadow-[var(--shadow-elevated)] border border-[#e2e8f0] flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#e2e8f0]">
          <div>
            <h2 id="modal-terms-title" className="font-bold text-[#0f172a] text-base sm:text-lg">
              Ketentuan Layanan & Penimbangan
            </h2>
            <p className="text-xs text-[#64748b] mt-0.5">
              Standar operasional penjemputan, penimbangan ulang di outlet, dan pembayaran.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup ketentuan layanan"
            onClick={onClose}
            className="p-1.5 text-[#64748b] hover:text-[#0f172a] rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-[#f8fafc] p-4 rounded-lg border border-[#e2e8f0]">
            <p className="text-[11px] text-[#64748b] font-semibold">Penimbangan Akurat</p>
            <p className="text-sm font-bold text-[#0f172a] mt-1">Timbang di Outlet</p>
            <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
              Berat perkiraan diisi saat memesan. Total akhir dikonfirmasi admin setelah cucian ditimbang di outlet.
            </p>
          </div>
          <div className="bg-[#f8fafc] p-4 rounded-lg border border-[#e2e8f0]">
            <p className="text-[11px] text-[#64748b] font-semibold">Biaya Logistik Kurir</p>
            <p className="text-sm font-bold text-[#0f172a] mt-1">Otomatis Sistem</p>
            <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
              Ongkos penjemputan dan pengantaran dihitung otomatis oleh sistem saat pesanan dibuat.
            </p>
          </div>
          <div className="bg-[#f8fafc] p-4 rounded-lg border border-[#e2e8f0]">
            <p className="text-[11px] text-[#64748b] font-semibold">Bukti Serah Terima</p>
            <p className="text-sm font-bold text-[#0f172a] mt-1">Foto Terverifikasi</p>
            <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
              Kurir melampirkan foto bukti serah terima saat penjemputan dan pengantaran selesai.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-[#e2e8f0]">
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            <span>Tutup</span>
          </button>
        </div>
      </div>
    </div>
  );
}
