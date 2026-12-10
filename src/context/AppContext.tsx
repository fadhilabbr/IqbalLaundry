'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  AdminTab,
  AuthLoginResponse,
  AuthUser,
  BackendRole,
  GuestView,
  KurirTab,
  Layanan,
  MemberTab,
  Role,
  ToastMessage,
} from '@/types';
import {
  loginAccount,
  logoutAccount,
  registerAccount,
  RegisterRequest,
} from '@/lib/api/auth.api';
import { ApiError, setUnauthorizedHandler } from '@/lib/api/client';
import { getKurirTugasHariIni } from '@/lib/api/kurir.api';
import { getPelangganMe } from '@/lib/api/pelanggan.api';
import { getPesananList } from '@/lib/api/pesanan.api';
import { isBackendRole } from '@/lib/auth';
import {
  adminTabToParam,
  guestViewToParam,
  kurirTabToParam,
  memberTabToParam,
  parseAdminTabParam,
  parseGuestViewParam,
  parseKurirTabParam,
  parseMemberTabParam,
  syncQueryParam,
} from '@/lib/urlState';

const AUTH_USER_STORAGE_KEY = 'iqbal_laundry_auth_user';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  user?: AuthUser;
}

interface AppContextType {
  role: Role;
  currentUser: AuthUser | null;
  authReady: boolean;
  isLoggingOut: boolean;
  setCurrentUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<AuthActionResult>;
  register: (payload: RegisterRequest) => Promise<AuthActionResult>;
  logout: () => Promise<void>;

  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;

  guestView: GuestView;
  setGuestView: (view: GuestView) => void;
  guestSelectedService: Layanan | null;
  setGuestSelectedService: (service: Layanan | null) => void;

  preselectedVoucherId: string;
  setPreselectedVoucherId: (id: string) => void;

  memberTab: MemberTab;
  setMemberTab: (tab: MemberTab) => void;

  kurirTab: KurirTab;
  setKurirTab: (tab: KurirTab) => void;
  kurirIsActive: boolean;
  setKurirIsActive: (active: boolean) => void;

  adminTab: AdminTab;
  setAdminTab: (tab: AdminTab) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function toAuthUser(res: AuthLoginResponse, namaLengkap?: string, noTelp?: string): AuthUser {
  const account = res.data?.account ?? null;
  return {
    user_id: res.user_id,
    email: res.email,
    role: res.role,
    nama_lengkap: namaLengkap ?? account?.nama_lengkap,
    no_telp: noTelp ?? account?.no_telp,
    is_active: account?.is_active,
    id_pelanggan: account?.id_pelanggan,
    alamat: account?.alamat ?? null,
    latitude: account?.latitude ?? null,
    longitude: account?.longitude ?? null,
    data: res.data,
  };
}

function readRoleCookie(): BackendRole | null {
  if (typeof document === 'undefined') return null;
  const pairs = document.cookie ? document.cookie.split(';') : [];
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = pair.slice(0, eqIndex).trim();
    if (name !== 'role') continue;
    const value = decodeURIComponent(pair.slice(eqIndex + 1).trim());
    return isBackendRole(value) ? value : null;
  }
  return null;
}

function parseStoredAuthJson(raw: string | null): AuthUser | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      typeof parsed.user_id !== 'string' ||
      typeof parsed.email !== 'string' ||
      !isBackendRole(parsed.role)
    ) {
      return null;
    }
    return parsed as AuthUser;
  } catch {
    return null;
  }
}

function readStoredAuthUser(): { user: AuthUser | null; persistent: boolean } {
  if (typeof window === 'undefined') return { user: null, persistent: true };
  try {
    const sessionUser = parseStoredAuthJson(
      window.sessionStorage.getItem(AUTH_USER_STORAGE_KEY)
    );
    if (sessionUser) {
      return { user: sessionUser, persistent: false };
    }
    const localUser = parseStoredAuthJson(
      window.localStorage.getItem(AUTH_USER_STORAGE_KEY)
    );
    if (localUser) {
      return { user: localUser, persistent: true };
    }
  } catch {
    // Ignore storage access errors
  }
  return { user: null, persistent: true };
}

function writeStoredAuthUser(user: AuthUser | null, persistent: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (!user) {
      window.sessionStorage.removeItem(AUTH_USER_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    } else if (persistent) {
      window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
      window.sessionStorage.removeItem(AUTH_USER_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
      window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [currentUser, setCurrentUserState] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [guestView, setGuestViewState] = useState<GuestView>('BERANDA');
  const [guestSelectedService, setGuestSelectedService] = useState<Layanan | null>(null);
  const [preselectedVoucherId, setPreselectedVoucherId] = useState<string>('');
  const [memberTab, setMemberTabState] = useState<MemberTab>('BERANDA');
  const [kurirTab, setKurirTabState] = useState<KurirTab>('JADWAL');
  const [kurirIsActive, setKurirIsActiveState] = useState<boolean>(true);
  const [adminTab, setAdminTabState] = useState<AdminTab>('ORDER_MASUK');

  const sessionVersionRef = useRef(0);
  const persistSessionRef = useRef(true);

  const setGuestView = useCallback(
    (view: GuestView) => {
      setGuestViewState(view);
      if (pathname === '/dashboard') {
        syncQueryParam('view', guestViewToParam(view), 'push');
      }
    },
    [pathname]
  );

  const setMemberTab = useCallback(
    (tab: MemberTab) => {
      setMemberTabState(tab);
      if (pathname === '/member') {
        syncQueryParam('tab', memberTabToParam(tab), 'push');
      }
    },
    [pathname]
  );

  const setKurirTab = useCallback(
    (tab: KurirTab) => {
      setKurirTabState(tab);
      if (pathname === '/kurir') {
        syncQueryParam('tab', kurirTabToParam(tab), 'push');
      }
    },
    [pathname]
  );

  const setAdminTab = useCallback(
    (tab: AdminTab) => {
      setAdminTabState(tab);
      if (pathname === '/admin') {
        syncQueryParam('tab', adminTabToParam(tab), 'push');
      }
    },
    [pathname]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncFromUrl = (allowHasil: boolean) => {
      const params = new URLSearchParams(window.location.search);
      if (pathname === '/dashboard') {
        setGuestViewState(parseGuestViewParam(params.get('view'), { allowHasil }));
      } else if (pathname === '/member') {
        setMemberTabState(parseMemberTabParam(params.get('tab')));
      } else if (pathname === '/kurir') {
        setKurirTabState(parseKurirTabParam(params.get('tab')));
      } else if (pathname === '/admin') {
        setAdminTabState(parseAdminTabParam(params.get('tab')));
      }
    };

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        syncFromUrl(false);
      }
    });

    const handlePopState = () => {
      syncFromUrl(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      cancelled = true;
      window.removeEventListener('popstate', handlePopState);
    };
  }, [pathname]);

  useEffect(() => {
    if (!isLoggingOut || pathname !== '/login') return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setIsLoggingOut(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isLoggingOut, pathname]);

  const setCurrentUser: React.Dispatch<React.SetStateAction<AuthUser | null>> = useCallback(
    (updater) => {
      setCurrentUserState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        writeStoredAuthUser(next, persistSessionRef.current);
        return next;
      });
    },
    []
  );

  const setKurirIsActive = useCallback(
    (active: boolean) => {
      setKurirIsActiveState(active);
      setCurrentUser((prev) =>
        prev && prev.role === 'kurir' ? { ...prev, is_active: active } : prev
      );
    },
    [setCurrentUser]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      sessionVersionRef.current += 1;
      setCurrentUser(null);
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [setCurrentUser]);

  // Verify stored session (or cookie-backed session in a new tab) against backend
  useEffect(() => {
    let cancelled = false;
    const version = ++sessionVersionRef.current;

    const verifySession = async () => {
      const { user: stored, persistent } = readStoredAuthUser();
      const cookieRole = readRoleCookie();
      persistSessionRef.current = persistent;

      if (!stored && !cookieRole) {
        if (!cancelled) setAuthReady(true);
        return;
      }

      const targetRole = cookieRole ?? stored?.role ?? null;
      if (!targetRole) {
        if (!cancelled) setAuthReady(true);
        return;
      }

      const baseUser: AuthUser =
        stored && stored.role === targetRole
          ? stored
          : {
              user_id: '',
              email:
                targetRole === 'admin'
                  ? 'Admin Panel'
                  : targetRole === 'kurir'
                  ? 'Kurir Operasional'
                  : '',
              role: targetRole,
              nama_lengkap:
                targetRole === 'admin'
                  ? 'Admin Panel'
                  : targetRole === 'kurir'
                  ? 'Kurir Operasional'
                  : undefined,
            };

      try {
        if (targetRole === 'user') {
          const profileRes = await getPelangganMe();
          if (cancelled || sessionVersionRef.current !== version) return;
          const profile = profileRes.data;
          setCurrentUser({
            ...baseUser,
            id_pelanggan: profile.id_pelanggan,
            nama_lengkap: profile.nama_lengkap,
            email: profile.email,
            no_telp: profile.no_telp,
            alamat: profile.alamat,
            latitude: profile.latitude,
            longitude: profile.longitude,
          });
        } else if (targetRole === 'kurir') {
          await getKurirTugasHariIni();
          if (cancelled || sessionVersionRef.current !== version) return;
          const activeFlag = baseUser.is_active ?? true;
          setKurirIsActiveState(activeFlag);
          setCurrentUser({ ...baseUser, is_active: activeFlag });
        } else if (targetRole === 'admin') {
          await getPesananList({ page: 1, limit: 1 });
          if (cancelled || sessionVersionRef.current !== version) return;
          setCurrentUser(baseUser);
        }
      } catch (err) {
        if (cancelled || sessionVersionRef.current !== version) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          void logoutAccount().catch(() => {});
          setCurrentUser(null);
        } else if (stored && stored.role === targetRole) {
          // Preserve stored identity if backend is temporarily unreachable
          setCurrentUser(stored);
        } else {
          setCurrentUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    };

    void verifySession();

    return () => {
      cancelled = true;
    };
  }, [setCurrentUser]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      rememberMe = true
    ): Promise<AuthActionResult> => {
      sessionVersionRef.current += 1;
      setIsLoggingOut(false);
      persistSessionRef.current = rememberMe;
      try {
        const res = await loginAccount({
          email: email.trim(),
          password,
          remember_me: rememberMe,
        });
        let user = toAuthUser(res.data);

        if (user.role === 'user') {
          try {
            const profileRes = await getPelangganMe();
            const profile = profileRes.data;
            user = {
              ...user,
              id_pelanggan: profile.id_pelanggan,
              nama_lengkap: profile.nama_lengkap,
              no_telp: profile.no_telp,
              alamat: profile.alamat,
              latitude: profile.latitude,
              longitude: profile.longitude,
            };
          } catch {
            // Account data from login response remains valid even if profile fetch fails
          }
        } else if (user.role === 'kurir') {
          setKurirIsActiveState(user.is_active ?? true);
        }

        setCurrentUser(user);
        setAuthReady(true);
        return { success: true, user };
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Gagal menghubungi server autentikasi. Silakan coba lagi.';
        return { success: false, error: message };
      }
    },
    [setCurrentUser]
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<AuthActionResult> => {
      sessionVersionRef.current += 1;
      try {
        const res = await registerAccount({
          ...payload,
          email: payload.email.trim(),
          nama_lengkap: payload.nama_lengkap.trim(),
          no_telp: payload.no_telp.trim(),
        });
        const user = res.data
          ? toAuthUser(res.data, payload.nama_lengkap.trim(), payload.no_telp.trim())
          : undefined;
        return { success: true, user };
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Gagal mendaftarkan akun. Silakan coba lagi.';
        return { success: false, error: message };
      }
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    sessionVersionRef.current += 1;
    setIsLoggingOut(true);
    try {
      await logoutAccount();
    } catch {
      // Clear client state even if backend cookie was already expired
    } finally {
      setCurrentUser(null);
      setGuestViewState('BERANDA');
      setGuestSelectedService(null);
      setPreselectedVoucherId('');
      setMemberTabState('BERANDA');
      setKurirTabState('JADWAL');
      setAdminTabState('ORDER_MASUK');
      setAuthReady(true);
      showToast('Anda telah keluar dari akun.', 'info');
      if (pathname === '/login') {
        setIsLoggingOut(false);
      } else {
        router.replace('/login');
      }
    }
  }, [pathname, router, setCurrentUser, showToast]);

  const role: Role = currentUser?.role ?? 'guest';

  return (
    <AppContext.Provider
      value={{
        role,
        currentUser,
        authReady,
        isLoggingOut,
        setCurrentUser,
        login,
        register,
        logout,
        toasts,
        showToast,
        dismissToast,
        guestView,
        setGuestView,
        guestSelectedService,
        setGuestSelectedService,
        preselectedVoucherId,
        setPreselectedVoucherId,
        memberTab,
        setMemberTab,
        kurirTab,
        setKurirTab,
        kurirIsActive,
        setKurirIsActive,
        adminTab,
        setAdminTab,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
