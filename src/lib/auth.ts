import { BackendRole, Role } from '@/types';

const VALID_BACKEND_ROLES: ReadonlySet<string> = new Set<BackendRole>([
  'admin',
  'kurir',
  'user',
]);

export function isBackendRole(value: unknown): value is BackendRole {
  return typeof value === 'string' && VALID_BACKEND_ROLES.has(value);
}

export function getRoleLabel(role: Role): string {
  switch (role) {
    case 'admin':
      return 'Admin Panel';
    case 'kurir':
      return 'Kurir Operasional';
    case 'user':
      return 'Member Terdaftar';
    case 'guest':
    default:
      return 'Pelanggan Tamu';
  }
}

export function getRouteForRole(role: Role): string {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'kurir':
      return '/kurir';
    case 'user':
      return '/member';
    case 'guest':
    default:
      return '/dashboard';
  }
}

export function getRequiredRoleForPath(pathname: string): BackendRole | null {
  const cleanPath = pathname.split(/[?#]/)[0];
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return 'admin';
  }
  if (cleanPath === '/kurir' || cleanPath.startsWith('/kurir/')) {
    return 'kurir';
  }
  if (cleanPath === '/member' || cleanPath.startsWith('/member/')) {
    return 'user';
  }
  return null;
}

export function canRoleAccessPath(role: Role, pathname: string): boolean {
  if (
    !pathname ||
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    pathname.includes('\\')
  ) {
    return false;
  }

  const cleanPath = pathname.split(/[?#]/)[0];
  const required = getRequiredRoleForPath(cleanPath);
  if (required) {
    return role === required;
  }

  if (
    cleanPath === '/dashboard' ||
    cleanPath.startsWith('/dashboard/') ||
    cleanPath === '/pesanan' ||
    cleanPath.startsWith('/pesanan/')
  ) {
    return true;
  }

  return false;
}
