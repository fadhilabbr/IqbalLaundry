'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  CircleNotch,
  Eye,
  EyeSlash,
  ShieldCheck,
  SignIn,
  Sparkle,
  Truck,
  UserPlus,
  WarningCircle,
} from '@phosphor-icons/react';
import BrandMark from '@/components/ui/BrandMark';
import { useApp } from '@/context/AppContext';
import { canRoleAccessPath, getRouteForRole } from '@/lib/auth';
import {
  loginSchema,
  LoginFormValues,
  registerSchema,
  RegisterFormValues,
} from '@/lib/validations';
import { AuthUser, Role } from '@/types';

type AuthMode = 'login' | 'register';

function resolveRedirectTarget(userRole: Role): string {
  if (typeof window !== 'undefined') {
    const from = new URLSearchParams(window.location.search).get('from');
    if (from && canRoleAccessPath(userRole, from)) {
      return from;
    }
  }
  return getRouteForRole(userRole);
}

export default function LoginPage() {
  'use no memo';

  const router = useRouter();
  const { authReady, currentUser, login, register: registerUser, showToast } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successUser, setSuccessUser] = useState<AuthUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled || typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'register') {
        setMode('register');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (authReady && currentUser && !isSubmitting) {
      router.replace(resolveRedirectTarget(currentUser.role));
    }
  }, [authReady, currentUser, isSubmitting, router]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      nama_lengkap: '',
      email: '',
      no_telp: '',
      password: '',
    },
  });

  const { errors: loginErrors } = loginForm.formState;
  const { errors: registerErrors } = registerForm.formState;

  const switchMode = (nextMode: AuthMode) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setSuccessUser(null);
    setShowPassword(false);
    loginForm.clearErrors();
    registerForm.clearErrors();
    setMode(nextMode);
  };

  const onLoginSubmit = async (data: LoginFormValues) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    const res = await login(data.email, data.password, rememberMe);
    if (!res.success || !res.user) {
      setErrorMsg(res.error || 'Email atau password salah.');
      setIsSubmitting(false);
      return;
    }

    setSuccessUser(res.user);
    router.replace(resolveRedirectTarget(res.user.role));
  };

  const onRegisterSubmit = async (data: RegisterFormValues) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    const regRes = await registerUser(data);
    if (!regRes.success) {
      setErrorMsg(regRes.error || 'Gagal mendaftarkan akun member.');
      setIsSubmitting(false);
      return;
    }

    showToast('Pendaftaran berhasil! Memproses masuk ke portal member...', 'success');

    const loginRes = await login(data.email, data.password, true);
    if (loginRes.success && loginRes.user) {
      setSuccessUser(loginRes.user);
      router.replace('/member');
      return;
    }

    loginForm.setValue('email', data.email);
    loginForm.setValue('password', '');
    setMode('login');
    setIsSubmitting(false);
    showToast('Akun berhasil dibuat. Silakan masuk menggunakan email dan password Anda.', 'info');
  };

  return (
    <div className="min-h-[100dvh] canvas-texture flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between gap-4 pb-4 border-b border-[#e2e8f0]">
        <Link
          href="/dashboard"
          className="group flex items-center gap-2.5 rounded-lg transition duration-150 ease-out"
        >
          <BrandMark />
          <div className="leading-tight">
            <span className="font-bold text-base sm:text-lg text-[#0f2342] group-hover:text-[#1d56d8] transition-colors duration-150 ease-out tracking-tight whitespace-nowrap block">
              Iqbal Laundry
            </span>
          </div>
        </Link>

        <Link
          href="/dashboard"
          className="min-h-[38px] text-xs font-semibold text-[#475569] hover:text-[#0f2342] bg-white hover:bg-[#f8fafc] border border-[#e2e8f0] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 shadow-2xs transition duration-150 ease-out whitespace-nowrap active:scale-[0.98]"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          <span>Beranda Layanan</span>
        </Link>
      </header>

      <main className="max-w-5xl mx-auto w-full py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Auth Form Card */}
        <section
          aria-labelledby="auth-heading"
          className="animate-enter lg:col-span-7 w-full bg-white border border-[#dce5f0] rounded-2xl p-6 sm:p-8 shadow-[var(--shadow-card)] flex flex-col justify-between gap-6"
        >
          <div className="flex flex-col gap-6">
            <div>
              <h1
                id="auth-heading"
                className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#0f2342] leading-tight"
              >
                {mode === 'login' ? 'Masuk ke Portal' : 'Daftar Membership'}
              </h1>
              <p className="text-sm text-[#475569] mt-1.5 leading-relaxed max-w-[55ch]">
                {mode === 'login'
                  ? 'Gunakan email terdaftar untuk akses Portal Member, Kurir, atau Admin.'
                  : 'Simpan alamat penjemputan, pakai voucher diskon, dan pantau semua cucian Anda.'}
              </p>
            </div>

            {/* Segmented Mode Switcher */}
            <div
              role="tablist"
              aria-label="Pilih mode autentikasi"
              className="grid grid-cols-2 gap-1 p-1 bg-[#f1f5f9] border border-[#e2e8f0] rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`h-10 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition duration-150 ease-out cursor-pointer active:scale-[0.98] ${
                  mode === 'login'
                    ? 'bg-white text-[#1d56d8] shadow-xs border border-[#dce5f0]'
                    : 'text-[#64748b] hover:text-[#0f2342]'
                }`}
              >
                <SignIn size={16} weight="bold" aria-hidden="true" />
                <span>Masuk</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`h-10 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition duration-150 ease-out cursor-pointer active:scale-[0.98] ${
                  mode === 'register'
                    ? 'bg-white text-[#1d56d8] shadow-xs border border-[#dce5f0]'
                    : 'text-[#64748b] hover:text-[#0f2342]'
                }`}
              >
                <UserPlus size={16} weight="bold" aria-hidden="true" />
                <span>Daftar Member</span>
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2.5"
              >
                <WarningCircle size={18} weight="fill" className="shrink-0 text-red-600" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successUser && (
              <div
                role="status"
                className="bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2.5"
              >
                <CheckCircle size={18} weight="fill" className="shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  Berhasil masuk sebagai <strong>{successUser.nama_lengkap || successUser.email}</strong>. Mengalihkan...
                </span>
              </div>
            )}

            {mode === 'login' ? (
              <form
                key="login-form"
                onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                noValidate
                className="flex flex-col gap-4"
              >
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold text-[#0f2342] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(loginErrors.email)}
                    {...loginForm.register('email')}
                    placeholder="nama@email.com"
                    className={`w-full h-11 bg-[#f8fafc] border rounded-lg px-3.5 text-sm text-[#0f2342] transition duration-150 ease-out focus:bg-white disabled:opacity-60 disabled:cursor-not-allowed ${
                      loginErrors.email
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                    }`}
                  />
                  {loginErrors.email && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium">
                      {loginErrors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="login-password" className="text-xs font-bold text-[#0f2342]">
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-xs font-semibold text-[#1d56d8] hover:text-[#1646b8] inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {showPassword ? (
                        <>
                          <EyeSlash size={14} weight="bold" aria-hidden="true" />
                          <span>Sembunyikan</span>
                        </>
                      ) : (
                        <>
                          <Eye size={14} weight="bold" aria-hidden="true" />
                          <span>Tampilkan</span>
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(loginErrors.password)}
                    {...loginForm.register('password')}
                    placeholder="Masukkan kata sandi"
                    className={`w-full h-11 bg-[#f8fafc] border rounded-lg px-3.5 text-sm text-[#0f2342] transition duration-150 ease-out focus:bg-white disabled:opacity-60 disabled:cursor-not-allowed ${
                      loginErrors.password
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                    }`}
                  />
                  {loginErrors.password && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium">
                      {loginErrors.password.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      disabled={isSubmitting}
                      className="w-4 h-4 rounded border-[#cbd5e1] accent-[#1d56d8]"
                    />
                    <span className="font-medium">Ingat sesi ini selama 7 hari</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 w-full bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-sm h-11 rounded-lg transition duration-150 ease-out shadow-[0_1px_2px_rgba(15,35,66,0.12)] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    <>
                      <SignIn size={16} weight="bold" aria-hidden="true" />
                      <span>Masuk Sekarang</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form
                key="register-form"
                onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
                noValidate
                className="flex flex-col gap-4"
              >
                <div>
                  <label
                    htmlFor="reg-nama"
                    className="block text-xs font-bold text-[#0f2342] mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="reg-nama"
                    type="text"
                    autoComplete="name"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(registerErrors.nama_lengkap)}
                    {...registerForm.register('nama_lengkap')}
                    placeholder="Contoh: Budi Santoso"
                    className={`w-full h-11 bg-[#f8fafc] border rounded-lg px-3.5 text-sm text-[#0f2342] transition duration-150 ease-out focus:bg-white disabled:opacity-60 ${
                      registerErrors.nama_lengkap
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                    }`}
                  />
                  {registerErrors.nama_lengkap && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium">
                      {registerErrors.nama_lengkap.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-bold text-[#0f2342] mb-1.5"
                    >
                      Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(registerErrors.email)}
                      {...registerForm.register('email')}
                      placeholder="budi@example.com"
                      className={`w-full h-11 bg-[#f8fafc] border rounded-lg px-3.5 text-sm text-[#0f2342] transition duration-150 ease-out focus:bg-white disabled:opacity-60 ${
                        registerErrors.email
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                      }`}
                    />
                    {registerErrors.email && (
                      <p className="text-xs text-red-600 mt-1.5 font-medium">
                        {registerErrors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-telp"
                      className="block text-xs font-bold text-[#0f2342] mb-1.5"
                    >
                      Nomor WhatsApp
                    </label>
                    <input
                      id="reg-telp"
                      type="tel"
                      autoComplete="tel"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(registerErrors.no_telp)}
                      {...registerForm.register('no_telp')}
                      placeholder="081234567890"
                      className={`w-full h-11 bg-[#f8fafc] border rounded-lg px-3.5 text-sm text-[#0f2342] tabular-nums transition duration-150 ease-out focus:bg-white disabled:opacity-60 ${
                        registerErrors.no_telp
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                      }`}
                    />
                    {registerErrors.no_telp && (
                      <p className="text-xs text-red-600 mt-1.5 font-medium">
                        {registerErrors.no_telp.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="reg-password" className="text-xs font-bold text-[#0f2342]">
                      Password
                    </label>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-xs font-semibold text-[#1d56d8] hover:text-[#1646b8] inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 whitespace-nowrap cursor-pointer"
                    >
                      {showPassword ? (
                        <>
                          <EyeSlash size={14} weight="bold" aria-hidden="true" />
                          <span>Sembunyikan</span>
                        </>
                      ) : (
                        <>
                          <Eye size={14} weight="bold" aria-hidden="true" />
                          <span>Tampilkan</span>
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    disabled={isSubmitting}
                    aria-invalid={Boolean(registerErrors.password)}
                    {...registerForm.register('password')}
                    placeholder="Minimal 8 karakter"
                    className={`w-full h-11 bg-[#f8fafc] border rounded-lg px-3.5 text-sm text-[#0f2342] transition duration-150 ease-out focus:bg-white disabled:opacity-60 ${
                      registerErrors.password
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-[#cbd5e1] focus:border-[#1d56d8]'
                    }`}
                  />
                  {registerErrors.password ? (
                    <p className="text-xs text-red-600 mt-1.5 font-medium">
                      {registerErrors.password.message}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#64748b] mt-1">
                      Gunakan kombinasi huruf dan angka minimal 8 karakter.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 w-full bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-sm h-11 rounded-lg transition duration-150 ease-out shadow-[0_1px_2px_rgba(15,35,66,0.12)] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                      <span>Mendaftarkan Akun...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} weight="bold" aria-hidden="true" />
                      <span>Daftar Member Sekarang</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          <div className="border-t border-[#e2e8f0] pt-4">
            <Link
              href="/dashboard"
              className="w-full min-h-[44px] bg-[#f8fafc] hover:bg-[#eef4ff] border border-[#e2e8f0] hover:border-[#c7dafc] text-xs font-semibold text-[#0f2342] hover:text-[#1d56d8] rounded-lg px-4 py-2.5 inline-flex items-center justify-center gap-2 transition duration-150 ease-out active:scale-[0.98]"
            >
              <span>Pesan Cepat sebagai Tamu (Tanpa Login)</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Right: Deep Navy Architectural Showcase */}
        <aside className="animate-enter lg:col-span-5 w-full bg-[#0f2342] text-white border border-[#1e3a66] rounded-2xl p-6 sm:p-8 shadow-[var(--shadow-elevated)] flex flex-col justify-between gap-6 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:28px_28px]"
          />

          <div className="relative space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-200 bg-white/10 border border-white/15 px-2.5 py-1 rounded-md">
              Sistem Terpadu Iqbal Laundry
            </span>
            <h2 className="text-xl font-bold tracking-tight text-white pt-1">
              Satu Gerbang untuk Semua Peran
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Setelah masuk, sistem mengarahkan otomatis ke ruang kerja sesuai peran akun Anda.
            </p>
          </div>

          <div className="relative space-y-3">
            <div className="bg-white/6 border border-white/12 rounded-xl p-4 flex items-start gap-3">
              <div className="size-9 rounded-lg bg-[#1d56d8] text-white flex items-center justify-center shrink-0">
                <Sparkle size={18} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Portal Member</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Simpan alamat jemput, gunakan voucher promo, dan cetak invoice riwayat pesanan.
                </p>
              </div>
            </div>

            <div className="bg-white/6 border border-white/12 rounded-xl p-4 flex items-start gap-3">
              <div className="size-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Truck size={18} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Portal Kurir</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Jadwal harian, rute Google Maps, status siaga, dan unggah foto bukti serah terima.
                </p>
              </div>
            </div>

            <div className="bg-white/6 border border-white/12 rounded-xl p-4 flex items-start gap-3">
              <div className="size-9 rounded-lg bg-white/15 text-white border border-white/20 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Admin Outlet</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Kelola pesanan, tugaskan kurir, konfirmasi kasir, tarif layanan, dan laporan keuangan.
                </p>
              </div>
            </div>
          </div>

          <p className="relative text-[11px] text-slate-400 border-t border-white/10 pt-4">
            Autentikasi dilindungi token JWT pada cookie HttpOnly terenkripsi.
          </p>
        </aside>
      </main>

      <footer className="max-w-5xl mx-auto w-full pt-4 border-t border-[#e2e8f0] text-center text-xs text-[#64748b] tabular-nums">
        © 2026 Iqbal Laundry · Layanan Laundry Antar-Jemput Profesional
      </footer>
    </div>
  );
}
