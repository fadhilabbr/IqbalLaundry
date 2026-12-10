'use client';

import React from 'react';
import {
  Basket,
  House,
  ClockCounterClockwise,
  Ticket,
  User,
  Plus,
} from '@phosphor-icons/react';
import { useApp } from '@/context/AppContext';
import BrandMark from '@/components/ui/BrandMark';
import SidebarAuthFooter from '@/components/navigation/SidebarAuthFooter';
import {
  ICON_SIZE,
  SIDEBAR_ASIDE_CLASS,
  SIDEBAR_NAV_ITEM_ACTIVE,
  SIDEBAR_NAV_ITEM_BASE,
  SIDEBAR_NAV_ITEM_INACTIVE,
} from '@/lib/ui';

export default function MemberSidebar() {
  const { memberTab, setMemberTab, currentUser } = useApp();

  const displayName =
    currentUser?.nama_lengkap || currentUser?.email || 'Member Iqbal Laundry';

  return (
    <aside className={SIDEBAR_ASIDE_CLASS}>
      <div className="hidden md:block pb-3.5 border-b border-[#e2e8f0]">
        <button
          type="button"
          onClick={() => setMemberTab('BERANDA')}
          className="group flex items-center gap-2.5 rounded-lg text-left cursor-pointer w-full"
        >
          <BrandMark />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0f2342] tracking-tight group-hover:text-[#1d56d8] transition-colors">
              Iqbal Laundry
            </p>
            <p className="text-[11px] font-medium text-[#64748b] leading-snug">
              Portal Member
            </p>
          </div>
        </button>
      </div>

      <nav
        aria-label="Navigasi member"
        className="grid grid-cols-5 md:flex md:flex-col gap-1 md:gap-1.5"
      >
        <button
          type="button"
          onClick={() => setMemberTab('BERANDA')}
          aria-current={memberTab === 'BERANDA' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            memberTab === 'BERANDA' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <House
            size={ICON_SIZE.md}
            weight={memberTab === 'BERANDA' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={() => setMemberTab('PESAN')}
          aria-current={memberTab === 'PESAN' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            memberTab === 'PESAN' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <Basket
            size={ICON_SIZE.md}
            weight={memberTab === 'PESAN' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Pesan</span>
        </button>

        <button
          type="button"
          onClick={() => setMemberTab('RIWAYAT')}
          aria-current={memberTab === 'RIWAYAT' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            memberTab === 'RIWAYAT' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <ClockCounterClockwise
            size={ICON_SIZE.md}
            weight={memberTab === 'RIWAYAT' ? 'bold' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Riwayat</span>
        </button>

        <button
          type="button"
          onClick={() => setMemberTab('VOUCHER')}
          aria-current={memberTab === 'VOUCHER' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            memberTab === 'VOUCHER' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <Ticket
            size={ICON_SIZE.md}
            weight={memberTab === 'VOUCHER' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Voucher</span>
        </button>

        <button
          type="button"
          onClick={() => setMemberTab('PROFIL')}
          aria-current={memberTab === 'PROFIL' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            memberTab === 'PROFIL' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <User
            size={ICON_SIZE.md}
            weight={memberTab === 'PROFIL' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span className="md:hidden">Profil</span>
          <span className="hidden md:inline">Profil & Alamat</span>
        </button>
      </nav>

      <div className="hidden md:flex md:flex-col gap-3 mt-auto">
        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 text-xs">
          <p className="font-bold text-[#0f2342] truncate">{displayName}</p>
          <p className="text-[#64748b] mt-0.5 truncate">
            {currentUser?.alamat || 'Alamat belum diatur'}
          </p>
          <button
            type="button"
            onClick={() => setMemberTab('PESAN')}
            className={`mt-3 flex items-center justify-center gap-1.5 w-full h-10 px-3 rounded-lg font-semibold text-xs transition duration-150 ease-out active:scale-[0.98] whitespace-nowrap cursor-pointer ${
              memberTab === 'PESAN'
                ? 'bg-[#eef4ff] text-[#1d56d8] border border-[#c7dafc]'
                : 'bg-[#1d56d8] hover:bg-[#1646b8] text-white'
            }`}
          >
            <Plus size={ICON_SIZE.sm} weight="bold" aria-hidden="true" />
            <span>Pesan Laundry Baru</span>
          </button>
        </div>

        <SidebarAuthFooter />
      </div>
    </aside>
  );
}
