import React from 'react';
import PortalShell from '@/components/layout/PortalShell';
import KurirSidebar from '@/components/navigation/KurirSidebar';
import RoleGuard from '@/components/providers/RoleGuard';

export default function KurirLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="kurir">
      <PortalShell sidebar={<KurirSidebar />}>{children}</PortalShell>
    </RoleGuard>
  );
}
