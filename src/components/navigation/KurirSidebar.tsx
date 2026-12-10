'use client';

import React from 'react';
import {
  CalendarCheck,
  MapTrifold,
  ClipboardText,
  User,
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

export default function KurirSidebar() {
  const { kurirTab, setKurirTab, kurirIsActive, currentUser } = useApp();

  return (
    <aside className={SIDEBAR_ASIDE_CLASS}>
      <div className="hidden md:block pb-3.5 border-b border-[#e2e8f0]">
        <button
          type="button"
          onClick={() => setKurirTab('JADWAL')}
          className="group flex items-center gap-2.5 rounded-lg text-left cursor-pointer w-full"
        >
          <BrandMark />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0f2342] tracking-tight group-hover:text-[#1d56d8] transition-colors">
              Iqbal Laundry
            </p>
            <p className="text-[11px] font-medium text-[#64748b] leading-snug">
              Portal Kurir
            </p>
          </div>
        </button>
      </div>

      <nav
        aria-label="Navigasi kurir"
        className="grid grid-cols-4 md:flex md:flex-col gap-1 md:gap-1.5"
      >
        <button
          type="button"
          onClick={() => setKurirTab('JADWAL')}
          aria-current={kurirTab === 'JADWAL' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            kurirTab === 'JADWAL' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <CalendarCheck
            size={ICON_SIZE.md}
            weight={kurirTab === 'JADWAL' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Jadwal</span>
        </button>

        <button
          type="button"
          onClick={() => setKurirTab('RUTE')}
          aria-current={kurirTab === 'RUTE' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            kurirTab === 'RUTE' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <MapTrifold
            size={ICON_SIZE.md}
            weight={kurirTab === 'RUTE' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Rute</span>
        </button>

        <button
          type="button"
          onClick={() => setKurirTab('TUGAS')}
          aria-current={kurirTab === 'TUGAS' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            kurirTab === 'TUGAS' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <ClipboardText
            size={ICON_SIZE.md}
            weight={kurirTab === 'TUGAS' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Tugas</span>
        </button>

        <button
          type="button"
          onClick={() => setKurirTab('PROFIL')}
          aria-current={kurirTab === 'PROFIL' ? 'page' : undefined}
          className={`${SIDEBAR_NAV_ITEM_BASE} ${
            kurirTab === 'PROFIL' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
          }`}
        >
          <User
            size={ICON_SIZE.md}
            weight={kurirTab === 'PROFIL' ? 'fill' : 'regular'}
            className="shrink-0"
            aria-hidden="true"
          />
          <span>Profil</span>
        </button>
      </nav>

      <div className="hidden md:flex md:flex-col gap-3 mt-auto">
        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`size-2.5 rounded-full ${
                kurirIsActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
              }`}
              aria-hidden="true"
            />
            <p className="font-bold text-[#0f2342]">
              {kurirIsActive ? 'Kurir Aktif Siaga' : 'Kurir Nonaktif'}
            </p>
          </div>
          <p className="text-[#64748b] mt-1.5 truncate">
            {currentUser?.nama_lengkap || currentUser?.email || 'Kurir Lapangan'}
          </p>
        </div>

        <SidebarAuthFooter />
      </div>
    </aside>
  );
}
