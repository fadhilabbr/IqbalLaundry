'use client';

import React from 'react';
import { UseFormReturn } from 'react-hook-form';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CircleNotch,
  Crosshair,
  MapPin,
} from '@phosphor-icons/react';
import { OrderProgressStepper, StepContextHeader } from './OrderStepChrome';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
} from '@/lib/format';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_BASE, cn } from '@/lib/ui';
import { OrderAddressFormValues } from '@/lib/validations';
import { GuestView } from '@/types';

interface OrderAddressStepProps {
  addressForm: UseFormReturn<OrderAddressFormValues>;
  watchedAddress: string;
  watchedLat: number | undefined;
  watchedLng: number | undefined;
  isLocating: boolean;
  onDetectLocation: () => void;
  onBack: () => void;
  onValidSubmit: () => void;
  onNavigateStep: (view: GuestView) => void;
}

export default function OrderAddressStep({
  addressForm,
  watchedAddress,
  watchedLat,
  watchedLng,
  isLocating,
  onDetectLocation,
  onBack,
  onValidSubmit,
  onNavigateStep,
}: OrderAddressStepProps) {
  'use no memo';

  const { errors } = addressForm.formState;

  return (
    <form
      onSubmit={addressForm.handleSubmit(onValidSubmit)}
      noValidate
      className="animate-enter bg-white border border-[#e2e8f0] rounded-xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5"
    >
      <StepContextHeader
        backLabel="Kembali ke Data Pesanan"
        onBack={onBack}
        title="Alamat & Titik Google Maps"
        description="Lengkapi alamat penjemputan dan deteksi koordinat GPS agar kurir cepat menemukan lokasi."
      />

      <OrderProgressStepper currentView="ALAMAT" onNavigate={onNavigateStep} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-[#e2e8f0] rounded-xl overflow-hidden flex flex-col bg-[#f8fafc]">
          <div className="bg-[#f8fafc] px-4 py-3 border-b border-[#e2e8f0] flex items-center justify-between gap-2">
            <span className="font-bold text-xs text-[#0f172a] inline-flex items-center gap-1.5">
              <MapPin size={16} weight="fill" className="text-[#1d56d8]" aria-hidden="true" />
              <span>Pratinjau Google Maps</span>
            </span>
            <a
              href={buildGoogleMapsDirectionsUrl(watchedLat, watchedLng, watchedAddress)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-[#1d56d8] hover:underline font-bold inline-flex items-center gap-1"
            >
              <span>Buka Maps</span>
              <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
            </a>
          </div>

          <div className="h-64 bg-slate-100">
            <iframe
              title="Peta Lokasi Penjemputan"
              src={buildGoogleMapsEmbedUrl(watchedLat, watchedLng, watchedAddress)}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <div className="px-4 py-2.5 text-[11px] text-[#64748b] bg-[#f8fafc] border-t border-[#e2e8f0] flex items-center justify-between gap-2 tabular-nums">
            <span>Titik Koordinat:</span>
            <span className="font-mono font-semibold text-[#0f172a]">
              {typeof watchedLat === 'number' && typeof watchedLng === 'number'
                ? `${watchedLat}, ${watchedLng}`
                : 'Berdasarkan alamat teks'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="guest-address"
              className="block text-xs font-bold text-[#0f172a] mb-1.5"
            >
              Alamat Lengkap Penjemputan
            </label>
            <textarea
              id="guest-address"
              rows={3}
              {...addressForm.register('alamat_jemput')}
              placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, patokan..."
              className={cn(
                INPUT_BASE,
                errors.alamat_jemput
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#cbd5e1] focus:border-[#1d56d8]'
              )}
            />
            {errors.alamat_jemput && (
              <p className="text-xs text-red-600 mt-1.5 font-medium">
                {errors.alamat_jemput.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0f172a]">
              Koordinat GPS (Opsional)
            </span>
            <button
              type="button"
              disabled={isLocating}
              onClick={onDetectLocation}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d56d8] bg-[#eef4ff] hover:bg-blue-100 border border-[#c7dafc] px-3 py-1.5 rounded-lg cursor-pointer transition duration-150 ease-out active:scale-[0.98] disabled:opacity-60"
            >
              {isLocating ? (
                <CircleNotch size={14} weight="bold" className="animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair size={14} weight="bold" aria-hidden="true" />
              )}
              <span>{isLocating ? 'Mendeteksi...' : 'Deteksi Lokasi GPS'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="guest-lat"
                className="block text-[11px] font-semibold text-[#475569] mb-1"
              >
                Latitude
              </label>
              <input
                id="guest-lat"
                type="number"
                step="any"
                {...addressForm.register('latitude', { valueAsNumber: true })}
                placeholder="-7.946713"
                className={cn(
                  INPUT_BASE,
                  'font-mono tabular-nums text-xs border-[#cbd5e1] focus:border-[#1d56d8]'
                )}
              />
              {errors.latitude && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  {errors.latitude.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="guest-lng"
                className="block text-[11px] font-semibold text-[#475569] mb-1"
              >
                Longitude
              </label>
              <input
                id="guest-lng"
                type="number"
                step="any"
                {...addressForm.register('longitude', { valueAsNumber: true })}
                placeholder="112.615668"
                className={cn(
                  INPUT_BASE,
                  'font-mono tabular-nums text-xs border-[#cbd5e1] focus:border-[#1d56d8]'
                )}
              />
              {errors.longitude && (
                <p className="text-xs text-red-600 mt-1 font-medium">
                  {errors.longitude.message}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#e2e8f0]">
        <button type="button" onClick={onBack} className={BTN_SECONDARY}>
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          <span>Kembali ke Data Pesanan</span>
        </button>
        <button type="submit" className={BTN_PRIMARY}>
          <span>Review & Buat Pesanan</span>
          <ArrowRight size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
