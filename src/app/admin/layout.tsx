import React from 'react';
import PortalShell from '@/components/layout/PortalShell';
import AdminSidebar from '@/components/navigation/AdminSidebar';
import RoleGuard from '@/components/providers/RoleGuard';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="admin">
      <PortalShell sidebar={<AdminSidebar />}>{children}</PortalShell>
    </RoleGuard>
  );
}
