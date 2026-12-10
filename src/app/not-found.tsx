import Link from 'next/link';
import { ArrowLeft, SignIn, WarningCircle } from '@phosphor-icons/react/dist/ssr';

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] canvas-texture flex flex-col items-center justify-center p-4 sm:p-6 text-center">
      <div className="max-w-md w-full bg-white border border-[#dce5f0] rounded-2xl p-6 sm:p-8 shadow-[var(--shadow-card)]">
        <div className="inline-flex items-center justify-center gap-2 px-3.5 py-2 mx-auto rounded-xl bg-[#eef4ff] text-[#1d56d8] border border-[#c7dafc]">
          <WarningCircle size={18} weight="fill" aria-hidden="true" />
          <span className="font-bold text-base tracking-tight tabular-nums">404</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0f2342] mt-4">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-sm text-[#475569] mt-2 leading-relaxed">
          Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-sm h-11 px-5 rounded-lg transition duration-150 ease-out shadow-[0_1px_2px_rgba(15,35,66,0.12)] whitespace-nowrap active:scale-[0.98] focus-visible:outline-none"
          >
            <ArrowLeft size={16} weight="bold" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] hover:border-[#cbd5e1] focus-visible:border-[#1d56d8] text-[#475569] hover:text-[#0f2342] font-semibold text-sm h-11 px-5 rounded-lg transition duration-150 ease-out whitespace-nowrap active:scale-[0.98] focus-visible:outline-none"
          >
            <SignIn size={16} weight="bold" aria-hidden="true" />
            <span>Halaman Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
