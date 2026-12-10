import React from 'react';
import PortalShell from '@/components/layout/PortalShell';
import MemberSidebar from '@/components/navigation/MemberSidebar';
import RoleGuard from '@/components/providers/RoleGuard';

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="user">
      <PortalShell sidebar={<MemberSidebar />}>{children}</PortalShell>
    </RoleGuard>
  );
}
