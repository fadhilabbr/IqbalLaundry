'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Basket,
  CircleNotch,
  MagnifyingGlass,
  MapPin,
  Minus,
  Plus,
  X,
} from '@phosphor-icons/react';
import { getRoleLabel, getRouteForRole } from '@/lib/auth';
import { buildGoogleMapsDirectionsUrl, formatRupiah, formatShortId } from '@/lib/format';
import { GuestRecentOrder } from '@/lib/guestHistory';
import { OUTLET_INFO } from '@/lib/outlet';
import { getOrderStatusMeta, getPaymentStatusMeta } from '@/lib/status';
import { BTN_PRIMARY, BTN_SECONDARY, INPUT_BASE, cn } from '@/lib/ui';
import { AuthUser, GuestView, Layanan } from '@/types';

interface CustomerDashboardViewProps {
  currentUser: AuthUser | null;
  isOutletOpen: boolean | null;
  recentGuestOrders: GuestRecentOrder[];
  openingRecentId: string | null;
  services: Layanan[];
  servicesLoading: boolean;
  servicesError: string | null;
  quickService: Layanan | null;
  quickWeight: number;
  quickEstimateTotal: number;
  lowestTarif: number | null;
  onSetView: (view: GuestView) => void;
  onOpenTerms: () => void;
  onLoadServices: () => void;
  onQuickServiceChange: (id: string) => void;
  onQuickWeightChange: (updater: (prev: number) => number) => void;
  onStartQuickOrder: () => void;
  onSelectService: (service: Layanan) => void;
  onOpenRecentOrder: (item: GuestRecentOrder) => void;
  onRemoveRecentOrder: (idPesanan: string) => void;
}

export default function CustomerDashboardView({
  currentUser,
  isOutletOpen,
  recentGuestOrders,
  openingRecentId,
  services,
  servicesLoading,
  servicesError,
  quickService,
  quickWeight,
  quickEstimateTotal,
  lowestTarif,
  onSetView,
  onOpenTerms,
  onLoadServices,
  onQuickServiceChange,
  onQuickWeightChange,
  onStartQuickOrder,
  onSelectService,
  onOpenRecentOrder,
  onRemoveRecentOrder,
}: CustomerDashboardViewProps) {
  const userName = currentUser?.nama_lengkap || currentUser?.email;

  return (
    <div className="animate-enter flex flex-col gap-6">
      {/* Light Page Header Bar */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e2e8f0]">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0f172a] leading-tight">
            Beranda
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] mt-1.5 tabular-nums">
            <span className="font-medium text-[#0f172a]">
              {isOutletOpen === true
                ? 'Buka hingga 21.00 WIB'
                : isOutletOpen === false
                ? 'Tutup · Buka 08.00 WIB'
                : 'Operasional 08.00 – 21.00 WIB'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Antar-jemput kurir · Kota Malang</span>
            {currentUser && (
              <>
                <span aria-hidden="true">·</span>
                <Link
                  href={getRouteForRole(currentUser.role)}
                  className="font-semibold text-[#1d56d8] hover:underline inline-flex items-center gap-1"
                >
                  <span>Buka {getRoleLabel(currentUser.role)}</span>
                  <ArrowRight size={12} weight="bold" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button type="button" onClick={onOpenTerms} className={BTN_SECONDARY}>
            <span>Ketentuan</span>
          </button>
          <button
            type="button"
            onClick={() => onSetView('PILIH_LAYANAN')}
            className={BTN_PRIMARY}
          >
            <Basket size={16} weight="bold" aria-hidden="true" />
            <span>Pesan Laundry</span>
          </button>
        </div>
      </header>

      {/* Main Asymmetric 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Recent Orders + Slim Outlet Tariff List */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Panel 1: Pesanan Terakhir */}
          <section className="bg-white border border-[#e2e8f0] rounded-xl shadow-[var(--shadow-card)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e2e8f0] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0f172a] text-sm sm:text-base">
                  Pesanan Terakhir
                </h2>
                {recentGuestOrders.length > 0 && (
                  <span className="text-xs font-semibold text-[#64748b] tabular-nums">
                    ({recentGuestOrders.length})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSetView('LACAK')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d56d8] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>Lacak ID lain</span>
                <ArrowRight size={13} weight="bold" aria-hidden="true" />
              </button>
            </div>

            {recentGuestOrders.length > 0 ? (
              <>
                <div className="divide-y divide-[#e2e8f0]">
                  {recentGuestOrders.map((item) => {
                    const statusMeta = getOrderStatusMeta(item.status_pesanan);
                    const payMeta = item.status_pembayaran
                      ? getPaymentStatusMeta(item.status_pembayaran)
                      : null;
                    const isOpening = openingRecentId === item.id_pesanan;
                    const isCompleted = item.status_pesanan === 'selesai';
                    const isCanceled = item.status_pesanan === 'dibatalkan';

                    return (
                      <div
                        key={item.id_pesanan}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span className="font-mono font-bold text-[#0f172a]">
                              {formatShortId(item.id_pesanan)}
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
                              <span
                                className={cn(
                                  'size-1.5 rounded-full shrink-0',
                                  isCompleted && 'bg-emerald-500',
                                  isCanceled && 'bg-red-500',
                                  !isCompleted && !isCanceled && 'bg-[#1d56d8]'
                                )}
                                aria-hidden="true"
                              />
                              <span>{statusMeta.shortLabel}</span>
                            </span>
                            {payMeta && (
                              <span className="text-[#64748b]">· {payMeta.shortLabel}</span>
                            )}
                          </div>

                          <p className="text-xs sm:text-sm text-[#334155] truncate tabular-nums">
                            {item.jenis_cucian} · {item.berat} kg ·{' '}
                            <span className="font-bold text-[#0f172a]">
                              {formatRupiah(item.total_harga)}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={Boolean(openingRecentId)}
                            onClick={() => onOpenRecentOrder(item)}
                            className="inline-flex items-center justify-center gap-1.5 border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] hover:border-[#cbd5e1] text-[#1d56d8] text-xs font-semibold h-8 px-3 rounded-lg cursor-pointer transition duration-150 ease-out active:scale-[0.98] disabled:opacity-60 whitespace-nowrap"
                          >
                            {isOpening ? (
                              <CircleNotch size={13} weight="bold" className="animate-spin" aria-hidden="true" />
                            ) : (
                              <MagnifyingGlass size={13} weight="bold" aria-hidden="true" />
                            )}
                            <span>{isOpening ? 'Memuat...' : 'Progres'}</span>
                          </button>

                          <button
                            type="button"
                            aria-label="Hapus dari daftar perangkat"
                            onClick={() => onRemoveRecentOrder(item.id_pesanan)}
                            className="size-8 rounded-lg text-[#64748b] hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer transition duration-150 ease-out"
                          >
                            <X size={14} weight="bold" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="px-5 py-2.5 bg-[#f8fafc] border-t border-[#e2e8f0] text-[11px] text-[#64748b]">
                  Disimpan lokal di browser ini agar bisa cek progres tanpa menyalin ulang ID.
                </p>
              </>
            ) : (
              <div className="px-5 py-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[#0f172a]">
                  Belum ada riwayat pesanan di perangkat ini
                </p>
                <p className="text-xs text-[#64748b] max-w-sm mx-auto leading-relaxed">
                  Pesanan yang Anda buat atau lacak akan tampil di sini untuk akses cepat.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onSetView('PILIH_LAYANAN')}
                    className={BTN_PRIMARY}
                  >
                    <span>Pesan Laundry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetView('LACAK')}
                    className={BTN_SECONDARY}
                  >
                    <span>Lacak dengan ID</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Panel 2: Tarif Layanan (Slim List) */}
          <section className="bg-white border border-[#e2e8f0] rounded-xl shadow-[var(--shadow-card)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e2e8f0] flex items-center justify-between gap-2">
              <h2 className="font-bold text-[#0f172a] text-sm sm:text-base">
                Tarif Layanan
              </h2>
              {lowestTarif !== null && (
                <span className="text-xs font-semibold text-[#475569] tabular-nums">
                  Mulai {formatRupiah(lowestTarif)}/kg
                </span>
              )}
            </div>

            {servicesLoading ? (
              <div className="p-5 space-y-2.5">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-10 rounded-lg bg-[#f8fafc] animate-pulse"
                  />
                ))}
              </div>
            ) : servicesError ? (
              <div className="p-5 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-red-700">{servicesError}</span>
                <button
                  type="button"
                  onClick={onLoadServices}
                  className={BTN_SECONDARY}
                >
                  Coba Lagi
                </button>
              </div>
            ) : services.length === 0 ? (
              <p className="text-xs text-[#64748b] px-5 py-6 text-center">
                Belum ada layanan tersedia saat ini.
              </p>
            ) : (
              <div className="divide-y divide-[#e2e8f0]">
                {services.map((srv) => (
                  <button
                    key={srv.id_layanan}
                    type="button"
                    onClick={() => onSelectService(srv)}
                    className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#f8fafc] transition duration-150 ease-out cursor-pointer group"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#0f172a] group-hover:text-[#1d56d8] transition-colors truncate">
                      {srv.jenis_layanan}
                    </span>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-sm font-bold text-[#0f172a] tabular-nums">
                        {formatRupiah(srv.tarif)}
                        <span className="text-xs font-normal text-[#64748b]">/kg</span>
                      </span>
                      <ArrowRight
                        size={14}
                        weight="bold"
                        className="text-[#94a3b8] group-hover:text-[#1d56d8] transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Sticky Estimator + Quiet Payment/Account Strip */}
        <aside className="lg:col-span-5 lg:sticky lg:top-6 flex flex-col gap-5">
          {/* Panel 3: Estimasi Biaya */}
          <section className="bg-white border border-[#e2e8f0] rounded-xl shadow-[var(--shadow-card)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e2e8f0]">
              <h2 className="font-bold text-[#0f172a] text-sm sm:text-base">
                Estimasi Biaya
              </h2>
            </div>

            <div className="p-5 space-y-4">
              {servicesLoading ? (
                <div className="h-28 rounded-lg bg-[#f8fafc] animate-pulse" />
              ) : servicesError ? (
                <div className="text-xs text-red-700 flex items-center justify-between gap-2">
                  <span>{servicesError}</span>
                  <button type="button" onClick={onLoadServices} className="font-semibold underline cursor-pointer">
                    Ulangi
                  </button>
                </div>
              ) : services.length === 0 ? (
                <p className="text-xs text-[#64748b]">Daftar layanan belum tersedia.</p>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="dash-quick-service"
                      className="block text-xs font-semibold text-[#334155] mb-1.5"
                    >
                      Paket Layanan
                    </label>
                    <select
                      id="dash-quick-service"
                      value={quickService?.id_layanan ?? ''}
                      onChange={(e) => onQuickServiceChange(e.target.value)}
                      className={cn(
                        INPUT_BASE,
                        'border-[#cbd5e1] focus:border-[#1d56d8] cursor-pointer text-xs sm:text-sm font-medium'
                      )}
                    >
                      {services.map((srv) => (
                        <option key={srv.id_layanan} value={srv.id_layanan}>
                          {srv.jenis_layanan} — {formatRupiah(srv.tarif)}/kg
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#334155]">
                      Perkiraan Berat
                    </span>
                    <div className="inline-flex items-center gap-1 bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-1">
                      <button
                        type="button"
                        aria-label="Kurangi berat"
                        disabled={quickWeight <= 0.5}
                        onClick={() =>
                          onQuickWeightChange((w) => Math.max(0.5, Number((w - 0.5).toFixed(1))))
                        }
                        className="size-7 rounded-md hover:bg-white text-[#0f172a] flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Minus size={14} weight="bold" aria-hidden="true" />
                      </button>
                      <span className="min-w-[56px] text-center text-xs sm:text-sm font-bold text-[#0f172a] tabular-nums">
                        {quickWeight} kg
                      </span>
                      <button
                        type="button"
                        aria-label="Tambah berat"
                        disabled={quickWeight >= 50}
                        onClick={() =>
                          onQuickWeightChange((w) => Math.min(50, Number((w + 0.5).toFixed(1))))
                        }
                        className="size-7 rounded-md hover:bg-white text-[#0f172a] flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Plus size={14} weight="bold" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#e2e8f0] flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-[#334155] block">
                        Perkiraan
                      </span>
                      <span className="text-[11px] text-[#64748b]">
                        Belum termasuk ongkir kurir
                      </span>
                    </div>
                    <span className="text-xl font-extrabold text-[#1d56d8] tabular-nums">
                      {formatRupiah(quickEstimateTotal)}
                    </span>
                  </div>
                </>
              )}

              <button
                type="button"
                disabled={!quickService || servicesLoading}
                onClick={onStartQuickOrder}
                className={cn(BTN_PRIMARY, 'w-full')}
              >
                <span>Pesan Paket Ini</span>
                <ArrowRight size={15} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Panel 4: Lokasi Outlet, Info Pembayaran & Akun */}
          <section className="bg-white border border-[#e2e8f0] rounded-xl shadow-[var(--shadow-card)] px-5 py-4 space-y-3">
            <div className="border-b border-[#e2e8f0] pb-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0f172a] inline-flex items-center gap-1.5">
                  <MapPin size={14} weight="fill" className="text-[#1d56d8] shrink-0" aria-hidden="true" />
                  <span>Outlet {OUTLET_INFO.name}</span>
                </span>
                <a
                  href={buildGoogleMapsDirectionsUrl(OUTLET_INFO.lat, OUTLET_INFO.lng, OUTLET_INFO.fullAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#1d56d8] hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <span>Buka Maps</span>
                  <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                </a>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed mt-1">
                {OUTLET_INFO.fullAddress}
              </p>
            </div>

            <p className="text-xs text-[#475569] leading-relaxed">
              QRIS · Virtual Account · Tunai/COD · Foto bukti kurir
            </p>

            <div className="border-t border-[#e2e8f0] pt-3 flex items-center justify-between gap-3">
              {currentUser ? (
                <>
                  <span className="text-xs text-[#475569] truncate">
                    Masuk sebagai <strong className="text-[#0f172a]">{userName}</strong>
                  </span>
                  <Link
                    href={getRouteForRole(currentUser.role)}
                    className="text-xs font-semibold text-[#1d56d8] hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Buka {getRoleLabel(currentUser.role)}</span>
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <>
                  <span className="text-xs text-[#475569]">
                    Simpan alamat & pakai voucher?
                  </span>
                  <Link
                    href="/login?mode=register"
                    className="text-xs font-semibold text-[#1d56d8] hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Daftar Member</span>
                    <ArrowRight size={13} weight="bold" aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
