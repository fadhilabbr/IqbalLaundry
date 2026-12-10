'use client';

import React from 'react';
import { Check, Info, WarningCircle, X } from '@phosphor-icons/react';
import { useApp } from '@/context/AppContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5 right-0 md:right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 md:px-0"
    >
      {toasts.map((toast) => {
        const cardStyles =
          toast.type === 'error'
            ? 'bg-white border-red-200 text-red-950'
            : toast.type === 'info'
            ? 'bg-white border-[#c7dafc] text-[#0f2342]'
            : 'bg-white border-emerald-200 text-emerald-950';

        const accentRail =
          toast.type === 'error'
            ? 'border-l-4 border-l-red-600'
            : toast.type === 'info'
            ? 'border-l-4 border-l-[#1d56d8]'
            : 'border-l-4 border-l-emerald-600';

        const iconWrapStyles =
          toast.type === 'error'
            ? 'bg-red-50 text-red-600 border border-red-200'
            : toast.type === 'info'
            ? 'bg-[#eef4ff] text-[#1d56d8] border border-[#c7dafc]'
            : 'bg-emerald-50 text-emerald-700 border border-emerald-200';

        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-enter pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 shadow-[var(--shadow-elevated)] transition duration-150 ease-out ${cardStyles} ${accentRail}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconWrapStyles}`}
                aria-hidden="true"
              >
                {toast.type === 'error' ? (
                  <WarningCircle size={16} weight="fill" aria-hidden="true" />
                ) : toast.type === 'info' ? (
                  <Info size={16} weight="fill" aria-hidden="true" />
                ) : (
                  <Check size={16} weight="bold" aria-hidden="true" />
                )}
              </span>
              <p className="text-xs font-semibold leading-snug break-words">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="p-1.5 -mr-1 rounded-lg text-[#64748b] hover:text-[#0f2342] hover:bg-slate-100 transition duration-150 ease-out shrink-0 cursor-pointer active:scale-[0.98]"
            >
              <X size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
