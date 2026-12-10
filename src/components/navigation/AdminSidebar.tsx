'use client';

import React from 'react';
import { Package, Tag, Truck, TrendUp } from '@phosphor-icons/react';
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

export default function AdminSidebar() {
  const { adminTab, setAdminTab } = useApp();

  const isOrdersActive = adminTab === 'ORDER_MASUK';

  return (
    <aside className={`${SIDEBAR_ASIDE_CLASS} md:justify-between`}>
      <div className="flex flex-col gap-4">
        <div className="hidden md:block pb-3.5 border-b border-[#e2e8f0]">
          <button
            type="button"
            onClick={() => setAdminTab('ORDER_MASUK')}
            className="group flex items-center gap-2.5 rounded-lg text-left cursor-pointer w-full"
          >
            <BrandMark />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0f2342] tracking-tight group-hover:text-[#1d56d8] transition-colors">
                Iqbal Laundry
              </p>
              <p className="text-[11px] font-medium text-[#64748b] leading-snug">
                Admin Panel
              </p>
            </div>
          </button>
        </div>

        <nav
          aria-label="Navigasi panel admin"
          className="grid grid-cols-4 md:flex md:flex-col gap-1 md:gap-1.5"
        >
          <button
            type="button"
            onClick={() => setAdminTab('ORDER_MASUK')}
            aria-current={isOrdersActive ? 'page' : undefined}
            className={`${SIDEBAR_NAV_ITEM_BASE} ${
              isOrdersActive ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
            }`}
          >
            <Package
              size={ICON_SIZE.md}
              weight={isOrdersActive ? 'fill' : 'regular'}
              className="shrink-0"
              aria-hidden="true"
            />
            <span className="md:hidden">Order</span>
            <span className="hidden md:inline">Order Masuk</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('LAYANAN')}
            aria-current={adminTab === 'LAYANAN' ? 'page' : undefined}
            className={`${SIDEBAR_NAV_ITEM_BASE} ${
              adminTab === 'LAYANAN' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
            }`}
          >
            <Tag
              size={ICON_SIZE.md}
              weight={adminTab === 'LAYANAN' ? 'fill' : 'regular'}
              className="shrink-0"
              aria-hidden="true"
            />
            <span className="md:hidden">Layanan</span>
            <span className="hidden md:inline">Layanan & Harga</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('ONGKIR')}
            aria-current={adminTab === 'ONGKIR' ? 'page' : undefined}
            className={`${SIDEBAR_NAV_ITEM_BASE} ${
              adminTab === 'ONGKIR' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
            }`}
          >
            <Truck
              size={ICON_SIZE.md}
              weight={adminTab === 'ONGKIR' ? 'fill' : 'regular'}
              className="shrink-0"
              aria-hidden="true"
            />
            <span className="md:hidden">Ongkir</span>
            <span className="hidden md:inline">Ongkir & Logistik</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('LAPORAN')}
            aria-current={adminTab === 'LAPORAN' ? 'page' : undefined}
            className={`${SIDEBAR_NAV_ITEM_BASE} ${
              adminTab === 'LAPORAN' ? SIDEBAR_NAV_ITEM_ACTIVE : SIDEBAR_NAV_ITEM_INACTIVE
            }`}
          >
            <TrendUp
              size={ICON_SIZE.md}
              weight={adminTab === 'LAPORAN' ? 'bold' : 'regular'}
              className="shrink-0"
              aria-hidden="true"
            />
            <span>Laporan</span>
          </button>
        </nav>
      </div>

      <div className="hidden md:flex md:flex-col gap-3 mt-auto">
        <SidebarAuthFooter />
      </div>
    </aside>
  );
}
