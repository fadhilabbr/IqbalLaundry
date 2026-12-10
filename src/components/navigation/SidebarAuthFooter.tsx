'use client';

import React from 'react';
import Link from 'next/link';
import { SignIn, SignOut } from '@phosphor-icons/react';
import { useApp } from '@/context/AppContext';
import { getRoleLabel } from '@/lib/auth';
import { ICON_SIZE } from '@/lib/ui';

export default function SidebarAuthFooter() {
  const { currentUser, logout, isLoggingOut } = useApp();

  const handleLogout = () => {
    if (isLoggingOut) return;
    void logout();
  };

  const displayName = currentUser?.nama_lengkap || currentUser?.email || 'Pengguna';
  const roleLabel = currentUser ? getRoleLabel(currentUser.role) : 'Pelanggan Tamu';

  return (
    <div className="hidden md:block pt-3.5 border-t border-[#e2e8f0]">
      {currentUser ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#eef4ff] text-[#1d56d8] font-bold text-xs flex items-center justify-center shrink-0 border border-[#c7dafc]">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0f2342] truncate leading-tight">
                {displayName}
              </p>
              <p className="text-[11px] font-medium text-[#64748b] truncate leading-tight mt-0.5">
                {roleLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="w-full h-10 px-3.5 rounded-lg border border-[#e2e8f0] bg-white hover:border-red-200 hover:bg-red-50 hover:text-red-700 text-[#475569] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition duration-150 ease-out cursor-pointer active:scale-[0.98] whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <SignOut size={ICON_SIZE.sm} weight="bold" aria-hidden="true" />
            <span>{isLoggingOut ? 'Keluar...' : 'Keluar Akun'}</span>
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          className="w-full bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-xs h-10 px-3.5 rounded-lg inline-flex items-center justify-center gap-2 shadow-[0_1px_2px_rgba(15,35,66,0.12)] transition duration-150 ease-out active:scale-[0.98] whitespace-nowrap"
        >
          <SignIn size={ICON_SIZE.sm} weight="bold" aria-hidden="true" />
          <span>Masuk ke Portal</span>
        </Link>
      )}
    </div>
  );
}
