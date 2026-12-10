'use client';

import React from 'react';
import Link from 'next/link';
import {
  House,
  Basket,
  MagnifyingGlass,
  User,
  SignIn,
  Clock,
  Phone,
  UserPlus,
  Sparkle,
} from '@phosphor-icons/react';
import { useApp } from '@/context/AppContext';
import BrandMark from '@/components/ui/BrandMark';
import SidebarAuthFooter from '@/components/navigation/SidebarAuthFooter';
import { getRouteForRole } from '@/lib/auth';
import {
  ICON_SIZE,
  SIDEBAR_ASIDE_CLASS,
  SIDEBAR_NAV_ITEM_ACTIVE,
  SIDEBAR_NAV_ITEM_BASE,
  SIDEBAR_NAV_ITEM_INACTIVE,
} from '@/lib/ui';

export default function GuestSidebar() {
  const { guestView, setGuestView, currentUser } = useApp();

  const isBeranda = guestView === 'BERANDA';
  const isPesan =
    guestView === 'PILIH_LAYANAN' ||
    guestView === 'PESAN' ||
    guestView === 'ALAMAT' ||
    guestView === 'KONFIRMASI' ||
    guestView === 'HASIL';
  const isLacak = guestView === 'LACAK';

  return (
    <aside className={SIDEBAR_ASIDE_CLASS}>
      <div className="hidden md:block pb-3.5 border-b border-[#e2e8f0]">
        <button
          type="button"
          onClick={() => setGuestView('BERANDA')}
          className="group flex items-center gap-2.5 rounded-lg text-left cursor-pointer w-full"
        >
          <BrandMark />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0f2342] tracking-tight group-hover:text-[#1d56d8] transition-colors">
              Iqbal Laundry
            </p>
            <p className="text-[11px] font-medium text-[#64748b] leading-snug">
              Portal Pelanggan
            </p>
          </div>
        </button>
      </div>

      <nav
        aria-label="Navigasi pelanggan"
        className="grid grid-cols-4 md:flex md:flex-col gap-1 md:gap-1.5"
      >
        <button
          type="button"
          onClick={() => setGuestView('BERANDA')}
          aria-current={isBeranda ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            isBeranda ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <House size={ICON_SIZE.md} weight={isBeranda ? 'fill' : 'regular'} className="shrink-0" aria-hidden="true" />
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isPesan) {
              setGuestView('PILIH_LAYANAN');
            }
          }}
          aria-current={isPesan ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            isPesan ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <Basket size={ICON_SIZE.md} weight={isPesan ? 'fill' : 'regular'} className="shrink-0" aria-hidden="true" />
          <span>Pesan</span>
        </button>

        <button
          type="button"
          onClick={() => setGuestView('LACAK')}
          aria-current={isLacak ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            isLacak ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <MagnifyingGlass size={ICON_SIZE.md} weight={isLacak ? 'bold' : 'regular'} className="shrink-0" aria-hidden="true" />
          <span>Lacak</span>
        </button>

        <Link
          href={currentUser ? getRouteForRole(currentUser.role) : '/login'}
          className="md:hidden relative flex flex-col items-center justify-center gap-1 min-h-[44px] py-1.5 px-2 rounded-lg text-[11px] font-medium leading-tight transition duration-150 ease-out text-center whitespace-nowrap text-[#64748b] hover:bg-[#f8fafc] hover:text-[#0f2342] active:scale-[0.98]"
        >
          {currentUser ? (
            <User size={ICON_SIZE.md} weight="regular" className="shrink-0" aria-hidden="true" />
          ) : (
            <SignIn size={ICON_SIZE.md} weight="regular" className="shrink-0 text-[#1d56d8]" aria-hidden="true" />
          )}
          <span>{currentUser ? 'Portal' : 'Masuk'}</span>
        </Link>
      </nav>

      <div className="hidden md:flex md:flex-col gap-3 mt-auto">
        {currentUser ? (
          <Link
            href={getRouteForRole(currentUser.role)}
            className="w-full bg-[#eef4ff] hover:bg-blue-100 border border-[#c7dafc] text-[#1d56d8] font-semibold text-xs h-10 px-3.5 rounded-lg inline-flex items-center justify-center gap-2 transition duration-150 ease-out active:scale-[0.98]"
          >
            <Sparkle size={ICON_SIZE.sm} weight="bold" aria-hidden="true" />
            <span>
              Buka Portal{' '}
              {currentUser.role === 'user'
                ? 'Member'
                : currentUser.role === 'admin'
                ? 'Admin'
                : 'Kurir'}
            </span>
          </Link>
        ) : (
          <Link
            href="/login?mode=register"
            className="w-full bg-[#eef4ff] hover:bg-blue-100 border border-[#c7dafc] text-[#1d56d8] font-semibold text-xs h-10 px-3.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition duration-150 ease-out active:scale-[0.98]"
          >
            <UserPlus size={ICON_SIZE.sm} weight="bold" aria-hidden="true" />
            <span>Daftar Membership</span>
          </Link>
        )}

        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 text-xs text-[#475569] space-y-1.5">
          <p className="font-bold text-[#0f2342] flex items-center gap-1.5">
            <Clock size={ICON_SIZE.xs} weight="bold" className="text-[#1d56d8] shrink-0" aria-hidden="true" />
            <span>Jam Operasional</span>
          </p>
          <p>Senin - Minggu · <span className="text-[#1d56d8] font-semibold tabular-nums">08.00 - 21.00</span></p>
          <p className="pt-2 border-t border-[#e2e8f0] text-[11px] text-[#64748b] flex items-center gap-1.5 tabular-nums">
            <Phone size={ICON_SIZE.xs} weight="bold" className="shrink-0" aria-hidden="true" />
            <span>0811-1111-1111</span>
          </p>
        </div>

        <SidebarAuthFooter />
      </div>
    </aside>
  );
}
