'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CircleNotch } from '@phosphor-icons/react';
import { useApp } from '@/context/AppContext';
import { getRouteForRole } from '@/lib/auth';
import { BackendRole } from '@/types';

interface RoleGuardProps {
  allowedRole: BackendRole;
  children: React.ReactNode;
}

export default function RoleGuard({ allowedRole, children }: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { authReady, currentUser, isLoggingOut } = useApp();

  useEffect(() => {
    if (!authReady || isLoggingOut) return;

    if (!currentUser) {
      const target = `/login?from=${encodeURIComponent(pathname || '/')}&auth_notice=login_required`;
      router.replace(target);
      return;
    }

    if (currentUser.role !== allowedRole) {
      const portal = getRouteForRole(currentUser.role);
      const target = `${portal}?auth_notice=forbidden&denied=${encodeURIComponent(pathname || '/')}`;
      router.replace(target);
    }
  }, [authReady, currentUser, isLoggingOut, allowedRole, pathname, router]);

  if (!authReady || isLoggingOut || !currentUser || currentUser.role !== allowedRole) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] p-6 text-center gap-3">
        <CircleNotch size={32} weight="bold" className="animate-spin text-[#1d56d8]" aria-hidden="true" />
        <p className="text-sm font-medium text-[#475569]">
          {isLoggingOut ? 'Mengeluarkan sesi Anda...' : 'Memverifikasi sesi akses Anda...'}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
