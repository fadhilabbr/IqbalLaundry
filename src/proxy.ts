import { NextRequest, NextResponse } from 'next/server';
import {
  getRequiredRoleForPath,
  getRouteForRole,
  isBackendRole,
} from '@/lib/auth';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const roleCookie = request.cookies.get('role')?.value;
  const hasTokenCookie = Boolean(
    request.cookies.get('access_token')?.value ||
      request.cookies.get('refresh_token')?.value
  );

  const requiredRole = getRequiredRoleForPath(pathname);

  if (isBackendRole(roleCookie) && hasTokenCookie) {
    if (pathname === '/login' || pathname.startsWith('/login/')) {
      return NextResponse.redirect(
        new URL(getRouteForRole(roleCookie), request.url)
      );
    }

    if (requiredRole && roleCookie !== requiredRole) {
      const portalUrl = new URL(getRouteForRole(roleCookie), request.url);
      portalUrl.searchParams.set('auth_notice', 'forbidden');
      portalUrl.searchParams.set('denied', pathname);
      return NextResponse.redirect(portalUrl);
    }
  } else if (requiredRole) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    loginUrl.searchParams.set('auth_notice', 'login_required');
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
