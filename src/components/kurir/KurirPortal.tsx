'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle,
  CircleNotch,
  MapTrifold,
  NavigationArrow,
  Phone,
  SignOut,
  Truck,
  UploadSimple,
  WarningCircle,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/lib/api/client';
import {
  getKurirTugasHariIni,
  updateKurirPesananStatus,
  updateKurirStatusAktif,
} from '@/lib/api/kurir.api';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildWhatsAppUrl,
  formatDateTimeID,
  formatRupiah,
  formatShortId,
  formatTimeID,
} from '@/lib/format';
import { getOrderStatusMeta } from '@/lib/status';
import { OUTLET_INFO } from '@/lib/outlet';
import { validateBuktiFoto } from '@/lib/validations';
import { KurirNextStatus, TugasKurir } from '@/types';

type ScheduleFilter = 'ALL' | 'ACTIVE' | 'COMPLETED';

function TaskTypeBadge({ type }: { type: TugasKurir['jenis_tugas'] }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${
        type === 'penjemputan'
          ? 'bg-[#eef4ff] text-[#1d56d8] border border-[#c7dafc]'
          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
      }`}
    >
      {type === 'penjemputan' ? 'Penjemputan' : 'Pengantaran'}
    </span>
  );
}

function isTaskDone(task: TugasKurir): boolean {
  if (task.status_pesanan === 'selesai') return true;
  if (task.jenis_tugas === 'penjemputan' && task.status_pesanan !== 'menunggu_penjemputan') {
    return true;
  }
  return false;
}

function getNextKurirTransition(task: TugasKurir): {
  nextStatus: KurirNextStatus;
  label: string;
  requiresPhoto: boolean;
} | null {
  switch (task.status_pesanan) {
    case 'menunggu_penjemputan':
      return {
        nextStatus: 'dijemput',
        label: 'Konfirmasi Dijemput (Upload Foto)',
        requiresPhoto: true,
      };
    case 'siap_diantar':
      return {
        nextStatus: 'sedang_diantar',
        label: 'Mulai Pengantaran (Sedang Diantar)',
        requiresPhoto: false,
      };
    case 'sedang_diantar':
      return {
        nextStatus: 'selesai',
        label: 'Konfirmasi Pesanan Selesai (Upload Foto)',
        requiresPhoto: true,
      };
    default:
      return null;
  }
}

export default function KurirPortal() {
  const {
    kurirTab,
    setKurirTab,
    kurirIsActive,
    setKurirIsActive,
    currentUser,
    isLoggingOut,
    logout,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tasks, setTasks] = useState<TugasKurir[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [isLoadingTasks, setIsLoadingTasks] = useState<boolean>(true);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('ALL');

  const [isTogglingActive, setIsTogglingActive] = useState<boolean>(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [catatan, setCatatan] = useState<string>('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmittingStatus, setIsSubmittingStatus] = useState<boolean>(false);
  const [lastCompletedOrderId, setLastCompletedOrderId] = useState<string | null>(null);
  const [lastUpdatedStatus, setLastUpdatedStatus] = useState<KurirNextStatus | null>(null);

  const fetchTasks = useCallback(async () => {
    setIsLoadingTasks(true);
    setTasksError(null);
    try {
      const res = await getKurirTugasHariIni();
      const list = Array.isArray(res.data) ? res.data : [];
      setTasks(list);
      setSelectedTaskId((prev) => {
        if (prev && list.some((t) => t.id_pesanan === prev)) return prev;
        return list[0]?.id_pesanan || '';
      });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat daftar tugas kurir.';
      setTasksError(msg);
    } finally {
      setIsLoadingTasks(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void fetchTasks();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchTasks]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (kurirTab === 'TUGAS') return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setLastCompletedOrderId(null);
      setLastUpdatedStatus(null);
    });
    return () => {
      cancelled = true;
    };
  }, [kurirTab]);

  const activeTask = tasks.find((t) => t.id_pesanan === selectedTaskId) || tasks[0] || null;
  const activeTransition = activeTask ? getNextKurirTransition(activeTask) : null;

  const resetProofForm = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileError(null);
    setCatatan('');
    setSubmitError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSelectTask = (task: TugasKurir, targetTab: 'TUGAS' | 'RUTE' = 'TUGAS') => {
    setSelectedTaskId(task.id_pesanan);
    setLastCompletedOrderId(null);
    setLastUpdatedStatus(null);
    resetProofForm();
    setKurirTab(targetTab);
  };

  const handleToggleActiveStatus = async () => {
    if (isTogglingActive) return;
    const nextValue = !kurirIsActive;
    setIsTogglingActive(true);
    try {
      const res = await updateKurirStatusAktif(nextValue);
      setKurirIsActive(nextValue);
      showToast(
        res.message || (nextValue ? 'Kurir sekarang aktif bekerja.' : 'Kurir sedang nonaktif.'),
        'success'
      );
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal mengubah status aktif kurir.';
      showToast(msg, 'error');
    } finally {
      setIsTogglingActive(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFileError(null);
    setSubmitError(null);
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    const errMsg = validateBuktiFoto(file);
    if (errMsg) {
      setFileError(errMsg);
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !activeTransition || isSubmittingStatus) return;

    setSubmitError(null);
    setFileError(null);

    if (activeTransition.requiresPhoto && !selectedFile) {
      const msg = 'Foto bukti serah-terima wajib dilampirkan untuk status ini.';
      setFileError(msg);
      showToast(msg, 'error');
      return;
    }

    if (catatan.trim().length > 500) {
      setSubmitError('Catatan maksimal 500 karakter.');
      return;
    }

    setIsSubmittingStatus(true);
    try {
      const res = await updateKurirPesananStatus(activeTask.id_pesanan, {
        status_pesanan: activeTransition.nextStatus,
        catatan: catatan.trim() || undefined,
        foto: selectedFile,
      });

      showToast(
        res.message ||
          `Status pesanan berhasil diperbarui menjadi ${getOrderStatusMeta(
            activeTransition.nextStatus
          ).label}.`,
        'success'
      );
      setLastCompletedOrderId(activeTask.id_pesanan);
      setLastUpdatedStatus(activeTransition.nextStatus);
      resetProofForm();
      await fetchTasks();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal memperbarui status pesanan kurir.';
      setSubmitError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmittingStatus(false);
    }
  };

  const handleLogout = () => {
    if (isLoggingOut) return;
    void logout();
  };

  const totalCount = tasks.length;
  const completedCount = tasks.filter(isTaskDone).length;
  const activeCount = totalCount - completedCount;

  const filteredTasks = tasks.filter((t) => {
    const done = isTaskDone(t);
    if (scheduleFilter === 'ACTIVE') return !done;
    if (scheduleFilter === 'COMPLETED') return done;
    return true;
  });

  const isDoneView =
    kurirTab === 'TUGAS' && Boolean(lastCompletedOrderId && lastUpdatedStatus);
  const activeWaUrl = activeTask ? buildWhatsAppUrl(activeTask.no_telp) : null;
  const kurirDisplayName =
    currentUser?.nama_lengkap || currentUser?.email || 'Kurir Operasional';

  return (
    <div className="flex-1 flex flex-col min-h-full p-4 sm:p-6 lg:p-8 gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#0f2342] leading-tight">
            {isDoneView
              ? 'Status Tugas Diperbarui'
              : kurirTab === 'JADWAL'
              ? 'Jadwal Antar-Jemput Hari Ini'
              : kurirTab === 'TUGAS'
              ? 'Detail & Konfirmasi Tugas'
              : kurirTab === 'RUTE'
              ? 'Navigasi Rute Kurir'
              : 'Profil & Status Siaga'}
          </h1>
          <p className="text-sm text-[#475569]">
            {isDoneView
              ? 'Pembaruan status dan bukti serah terima telah tercatat di server.'
              : kurirTab === 'JADWAL'
              ? 'Ketuk tugas untuk melihat detail pelanggan, peta rute, dan unggah bukti.'
              : kurirTab === 'TUGAS'
              ? activeTask
                ? `${activeTask.jenis_tugas === 'penjemputan' ? 'Penjemputan' : 'Pengantaran'} · ${
                    activeTask.nama_pelanggan
                  }`
                : 'Pilih tugas dari daftar jadwal.'
              : kurirTab === 'RUTE'
              ? 'Peta Google Maps dan urutan titik pemberhentian kurir.'
              : 'Atur status ketersediaan Anda untuk penugasan oleh Admin.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {kurirTab !== 'PROFIL' && (
            <button
              type="button"
              disabled={isTogglingActive}
              onClick={() => void handleToggleActiveStatus()}
              className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-lg text-xs font-bold border transition duration-150 ease-out cursor-pointer active:scale-[0.98] disabled:opacity-60 ${
                kurirIsActive
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span
                className={`size-2.5 rounded-full ${
                  kurirIsActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {isTogglingActive
                  ? 'Menyimpan...'
                  : kurirIsActive
                  ? 'Siaga: Aktif'
                  : 'Siaga: Nonaktif'}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={isLoadingTasks}
            onClick={() => void fetchTasks()}
            className="inline-flex items-center gap-1.5 bg-white border border-[#e2e8f0] hover:border-[#cbd5e1] hover:bg-[#f8fafc] text-xs font-semibold text-[#475569] hover:text-[#0f2342] h-10 px-3.5 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
          >
            <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {tasksError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs font-semibold flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <WarningCircle size={18} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
            <span>{tasksError}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchTasks()}
            className="px-3 py-1.5 bg-white border border-red-200 rounded-lg font-semibold text-red-800 cursor-pointer shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* =========================================================================
          CONFIRMATION SUCCESS SCREEN
      ========================================================================== */}
      {isDoneView && (
        <div className="animate-enter bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5 max-w-xl">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-2">
            <CheckCircle size={32} weight="fill" className="text-emerald-600 mx-auto" aria-hidden="true" />
            <h2 className="text-lg font-bold text-emerald-950">Tugas Diperbarui</h2>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Pesanan <span className="font-mono font-bold">{lastCompletedOrderId}</span> telah diperbarui ke status{' '}
              <strong>
                {lastUpdatedStatus ? getOrderStatusMeta(lastUpdatedStatus).label : ''}
              </strong>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setLastCompletedOrderId(null);
              setLastUpdatedStatus(null);
              setKurirTab('JADWAL');
            }}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-sm h-11 rounded-lg cursor-pointer active:scale-[0.98]"
          >
            <ArrowLeft size={16} weight="bold" aria-hidden="true" />
            <span>Kembali ke Jadwal Hari Ini</span>
          </button>
        </div>
      )}

      {/* =========================================================================
          JADWAL KURIR
      ========================================================================== */}
      {!isDoneView && kurirTab === 'JADWAL' && (
        <div className="animate-enter bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter status tugas">
            {(
              [
                { id: 'ALL', label: 'Semua', count: totalCount },
                { id: 'ACTIVE', label: 'Aktif', count: activeCount },
                { id: 'COMPLETED', label: 'Selesai', count: completedCount },
              ] as const
            ).map((item) => {
              const isSelected = scheduleFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScheduleFilter(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 h-10 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition duration-150 ease-out active:scale-[0.98] ${
                    isSelected
                      ? 'bg-[#1d56d8] text-white shadow-2xs'
                      : 'bg-[#f8fafc] text-[#475569] border border-[#e2e8f0] hover:bg-white hover:text-[#0f2342]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#0f2342] border border-[#e2e8f0]'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>

          {isLoadingTasks ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] animate-pulse" />
              ))}
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="border border-dashed border-[#cbd5e1] bg-[#f8fafc] rounded-xl p-8 text-center space-y-2">
              <CalendarCheck size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-[#0f2342]">Belum ada tugas untuk ditampilkan</p>
              <p className="text-xs text-[#64748b]">
                Tugas penjemputan & pengantaran yang ditugaskan Admin akan muncul di sini.
              </p>
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {filteredTasks.map((t) => {
                  const done = isTaskDone(t);
                  const isSelected = t.id_pesanan === activeTask?.id_pesanan;
                  const statusMeta = getOrderStatusMeta(t.status_pesanan);
                  return (
                    <button
                      key={t.id_pesanan}
                      type="button"
                      onClick={() => handleSelectTask(t)}
                      className={`w-full text-left border rounded-xl p-4 space-y-2.5 cursor-pointer transition duration-150 ease-out active:scale-[0.99] ${
                        isSelected
                          ? 'border-[#1d56d8] bg-[#eef4ff]/60'
                          : 'border-[#e2e8f0] bg-[#f8fafc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[#0f2342] tabular-nums">
                            {formatTimeID(t.created_at)}
                          </span>
                          <TaskTypeBadge type={t.jenis_tugas} />
                        </div>
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusMeta.badgeClass}`}>
                          {statusMeta.shortLabel}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-[#0f2342]">
                          {t.nama_pelanggan}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748b]">
                          {formatShortId(t.id_pesanan)}
                        </p>
                        <p className="text-xs text-[#475569] mt-1 leading-relaxed">{t.alamat}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#e2e8f0] text-xs text-[#64748b] tabular-nums">
                        <span>
                          {t.jenis_cucian} · {t.berat} kg
                        </span>
                        <span className="font-bold text-[#1d56d8] inline-flex items-center gap-1">
                          <span>{done ? 'Detail' : 'Proses'}</span>
                          <ArrowRight size={14} weight="bold" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="hidden md:block border border-[#e2e8f0] rounded-xl overflow-hidden">
                <div className="bg-[#f8fafc] px-5 py-3 border-b border-[#e2e8f0] grid grid-cols-12 gap-4 text-xs font-bold text-[#475569]">
                  <span className="col-span-2">Tugas</span>
                  <span className="col-span-4">Pelanggan & Cucian</span>
                  <span className="col-span-4">Alamat Tujuan</span>
                  <span className="col-span-2 text-right">Status</span>
                </div>
                <div className="divide-y divide-[#e2e8f0]">
                  {filteredTasks.map((t) => {
                    const isSelected = t.id_pesanan === activeTask?.id_pesanan;
                    const statusMeta = getOrderStatusMeta(t.status_pesanan);
                    return (
                      <button
                        key={t.id_pesanan}
                        type="button"
                        onClick={() => handleSelectTask(t)}
                        className={`w-full text-left px-5 py-4 grid grid-cols-12 gap-4 items-center cursor-pointer transition duration-150 ease-out ${
                          isSelected
                            ? 'bg-[#eef4ff]/70 shadow-[inset_3px_0_0_#1d56d8]'
                            : 'bg-white hover:bg-[#f8fafc]'
                        }`}
                      >
                        <span className="col-span-2 flex flex-col items-start gap-1">
                          <span className="font-bold text-xs text-[#0f2342] tabular-nums">
                            {formatTimeID(t.created_at)}
                          </span>
                          <TaskTypeBadge type={t.jenis_tugas} />
                        </span>

                        <span className="col-span-4 min-w-0 block">
                          <span className="block font-bold text-sm text-[#0f2342] truncate">
                            {t.nama_pelanggan}
                          </span>
                          <span className="block text-xs text-[#64748b] tabular-nums mt-0.5 truncate">
                            {t.jenis_cucian} · {t.berat} kg · {formatRupiah(t.total_harga)}
                          </span>
                        </span>

                        <span className="col-span-4 min-w-0 block">
                          <span className="block text-xs font-medium text-[#0f2342] line-clamp-2">
                            {t.alamat}
                          </span>
                          <span className="block font-mono text-[11px] text-[#64748b] mt-0.5">
                            {formatShortId(t.id_pesanan)}
                          </span>
                        </span>

                        <span className="col-span-2 flex justify-end">
                          <span
                            className={`inline-flex items-center text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.shortLabel}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          DETAIL TUGAS & UPLOAD BUKTI
      ========================================================================== */}
      {!isDoneView && kurirTab === 'TUGAS' && (
        activeTask ? (
          <div className="animate-enter space-y-4">
            {tasks.length > 1 && (
              <div className="bg-white border border-[#dce5f0] rounded-xl px-4 py-3 shadow-[var(--shadow-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <span className="text-xs font-semibold text-[#475569] tabular-nums">
                  Menampilkan tugas{' '}
                  <strong className="text-[#0f2342]">
                    {tasks.findIndex((t) => t.id_pesanan === activeTask.id_pesanan) + 1}
                  </strong>{' '}
                  dari <strong className="text-[#0f2342]">{tasks.length}</strong>
                </span>
                <select
                  aria-label="Pilih tugas aktif"
                  value={activeTask.id_pesanan}
                  onChange={(e) => {
                    const nextTask = tasks.find((t) => t.id_pesanan === e.target.value);
                    if (nextTask) {
                      handleSelectTask(nextTask, 'TUGAS');
                    }
                  }}
                  className="bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0f2342] cursor-pointer max-w-full sm:max-w-xs"
                >
                  {tasks.map((t, idx) => (
                    <option key={t.id_pesanan} value={t.id_pesanan}>
                      #{idx + 1} · {t.nama_pelanggan} ({t.jenis_tugas === 'penjemputan' ? 'Jemput' : 'Antar'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 pb-3.5 border-b border-[#e2e8f0]">
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#1d56d8]">ID Pesanan</span>
                  <h2 className="font-mono text-xs sm:text-sm font-bold text-[#0f2342] mt-0.5 break-all">
                    {activeTask.id_pesanan}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <TaskTypeBadge type={activeTask.jenis_tugas} />
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      getOrderStatusMeta(activeTask.status_pesanan).badgeClass
                    }`}
                  >
                    {getOrderStatusMeta(activeTask.status_pesanan).shortLabel}
                  </span>
                </div>
              </div>

              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4 space-y-3 text-xs sm:text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748b]">Pelanggan</span>
                  <span className="font-bold text-[#0f2342] text-right">
                    {activeTask.nama_pelanggan}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748b] shrink-0">Alamat</span>
                  <span className="font-medium text-[#0f2342] text-right">
                    {activeTask.alamat}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748b]">Cucian</span>
                  <span className="font-medium text-[#0f2342] tabular-nums text-right">
                    {activeTask.jenis_cucian} · {activeTask.berat} kg
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748b]">Total Tagihan</span>
                  <span className="font-extrabold text-[#1d56d8] tabular-nums">
                    {formatRupiah(activeTask.total_harga)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#64748b]">Waktu Masuk</span>
                  <span className="text-[#0f2342] tabular-nums">
                    {formatDateTimeID(activeTask.created_at)}
                  </span>
                </div>
              </div>

              {/* Quick Field Contact Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <a
                  href={`tel:${activeTask.no_telp}`}
                  className="inline-flex items-center justify-center gap-1.5 bg-[#f8fafc] border border-[#e2e8f0] hover:border-[#cbd5e1] text-xs font-bold text-[#0f2342] h-11 rounded-lg active:scale-[0.98]"
                >
                  <Phone size={16} weight="bold" className="text-[#1d56d8]" aria-hidden="true" />
                  <span>Telepon</span>
                </a>
                {activeWaUrl && (
                  <a
                    href={activeWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold text-emerald-800 h-11 rounded-lg active:scale-[0.98]"
                  >
                    <WhatsappLogo size={16} weight="fill" className="text-emerald-600" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setKurirTab('RUTE')}
                  className="w-full sm:w-auto sm:flex-1 inline-flex items-center justify-center gap-2 bg-[#eef4ff] border border-[#c7dafc] hover:bg-blue-100 text-xs font-bold text-[#1d56d8] h-11 px-4 rounded-lg cursor-pointer whitespace-nowrap active:scale-[0.98]"
                >
                  <MapTrifold size={16} weight="bold" aria-hidden="true" />
                  <span>Buka Peta Rute</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKurirTab('JADWAL')}
                  className="inline-flex items-center justify-center gap-1.5 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-xs font-semibold text-[#475569] h-11 px-4 rounded-lg cursor-pointer whitespace-nowrap active:scale-[0.98]"
                >
                  <ArrowLeft size={14} weight="bold" aria-hidden="true" />
                  <span>Jadwal</span>
                </button>
              </div>
            </div>

            {activeTransition ? (
              <form
                onSubmit={(e) => void handleSubmitStatusUpdate(e)}
                noValidate
                className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5"
              >
                <div className="flex items-center gap-2 border-b border-[#e2e8f0] pb-3.5">
                  <Camera size={18} weight="bold" className="text-[#1d56d8]" aria-hidden="true" />
                  <h2 className="font-bold text-[#0f2342] text-base">
                    Pembaruan Status & Bukti Serah Terima
                  </h2>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2"
                  >
                    <WarningCircle size={16} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="bg-[#eef4ff] border border-[#c7dafc] rounded-xl p-4 text-xs text-[#0f2342] flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-semibold text-[#475569]">
                    {getOrderStatusMeta(activeTask.status_pesanan).label}
                  </span>
                  <ArrowRight size={14} weight="bold" className="text-[#1d56d8] shrink-0" aria-hidden="true" />
                  <span className="font-bold text-[#1d56d8]">
                    {getOrderStatusMeta(activeTransition.nextStatus).label}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0f2342] mb-1.5">
                    Foto Bukti Serah Terima{' '}
                    {activeTransition.requiresPhoto ? (
                      <span className="text-red-600">* (Wajib)</span>
                    ) : (
                      <span className="text-[#64748b] font-normal">(Opsional)</span>
                    )}
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="border-2 border-dashed border-[#c7dafc] rounded-xl p-4 text-center bg-[#f8fafc] space-y-3">
                    {previewUrl && selectedFile ? (
                      <div className="space-y-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewUrl}
                          alt="Pratinjau foto bukti serah terima"
                          className="max-h-52 mx-auto rounded-lg object-cover border border-[#e2e8f0] shadow-xs"
                        />
                        <p className="text-xs font-semibold text-[#0f2342] tabular-nums">
                          {selectedFile.name} · {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(null);
                            setPreviewUrl(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                        >
                          Hapus / Ganti Foto
                        </button>
                      </div>
                    ) : (
                      <div className="py-2 space-y-2.5">
                        <p className="text-xs text-[#475569]">
                          Format .jpg, .jpeg, .png, atau .webp (Maks. 5 MB)
                        </p>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 bg-white border border-[#cbd5e1] hover:border-[#1d56d8] hover:bg-[#eef4ff] text-xs font-bold text-[#1d56d8] px-4 h-10 rounded-lg cursor-pointer active:scale-[0.98]"
                        >
                          <UploadSimple size={16} weight="bold" aria-hidden="true" />
                          <span>Pilih / Ambil Foto Bukti</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {fileError && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium">{fileError}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="kurir-catatan"
                    className="block text-xs font-bold text-[#0f2342] mb-1.5"
                  >
                    Catatan Lapangan (Opsional, maks. 500 karakter)
                  </label>
                  <textarea
                    id="kurir-catatan"
                    rows={3}
                    maxLength={500}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Diterima langsung oleh pemilik di teras rumah..."
                    className="w-full bg-[#f8fafc] focus:bg-white border border-[#cbd5e1] focus:border-[#1d56d8] rounded-lg px-3.5 py-2.5 text-sm text-[#0f2342]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingStatus}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-sm h-11 rounded-lg shadow-sm cursor-pointer active:scale-[0.98] disabled:opacity-60"
                >
                  {isSubmittingStatus ? (
                    <>
                      <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                      <span>Mengunggah & Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check size={16} weight="bold" aria-hidden="true" />
                      <span>{activeTransition.label}</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="bg-white border border-[#dce5f0] rounded-2xl p-6 shadow-[var(--shadow-card)] space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle size={18} weight="fill" className="text-emerald-600" aria-hidden="true" />
                  <span>Tidak ada aksi kurir tersisa</span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Pesanan ini sedang berada pada status{' '}
                  <strong>{getOrderStatusMeta(activeTask.status_pesanan).label}</strong> dan tidak memerlukan transisi dari kurir saat ini.
                </p>
              </div>
            )}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#dce5f0] rounded-2xl p-8 text-center space-y-3 shadow-[var(--shadow-card)]">
            <Truck size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-[#0f2342]">Belum ada tugas dipilih</p>
            <button
              type="button"
              onClick={() => setKurirTab('JADWAL')}
              className="inline-flex items-center justify-center bg-[#1d56d8] text-white text-xs font-semibold px-4 h-10 rounded-lg cursor-pointer"
            >
              Lihat Jadwal Hari Ini
            </button>
          </div>
        )
      )}

      {/* =========================================================================
          RUTE PENGANTARAN (GOOGLE MAPS)
      ========================================================================== */}
      {!isDoneView && kurirTab === 'RUTE' && (
        activeTask ? (
          <div className="animate-enter space-y-6">
            <div className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="border border-[#e2e8f0] rounded-xl overflow-hidden flex flex-col">
                  <div className="bg-[#f8fafc] px-4 py-3 border-b border-[#e2e8f0] flex items-center justify-between text-xs font-bold text-[#0f2342]">
                    <span>Peta Lokasi Tujuan</span>
                    <TaskTypeBadge type={activeTask.jenis_tugas} />
                  </div>
                  <div className="h-64 bg-slate-100">
                    <iframe
                      title="Navigasi Google Maps Kurir"
                      src={buildGoogleMapsEmbedUrl(
                        activeTask.latitude,
                        activeTask.longitude,
                        activeTask.alamat
                      )}
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-5">
                  <div>
                    <div className="border-b border-[#e2e8f0] pb-3 mb-3">
                      <h2 className="font-bold text-[#0f2342] text-base">
                        Tujuan Aktif · {activeTask.nama_pelanggan}
                      </h2>
                    </div>
                    <div className="space-y-2.5 text-xs sm:text-sm">
                      <div className="flex justify-between gap-4 py-1 border-b border-[#e2e8f0]">
                        <span className="text-[#64748b] shrink-0">Alamat</span>
                        <span className="font-medium text-[#0f2342] text-right">
                          {activeTask.alamat}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 py-1 border-b border-[#e2e8f0]">
                        <span className="text-[#64748b]">Koordinat</span>
                        <span className="font-mono text-xs text-[#0f2342] tabular-nums">
                          {activeTask.latitude != null && activeTask.longitude != null
                            ? `${activeTask.latitude}, ${activeTask.longitude}`
                            : 'Berdasarkan teks alamat'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 py-1">
                        <span className="text-[#64748b]">Kontak</span>
                        <a
                          href={`tel:${activeTask.no_telp}`}
                          className="font-semibold text-[#1d56d8] hover:underline tabular-nums"
                        >
                          {activeTask.no_telp}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href={buildGoogleMapsDirectionsUrl(
                        activeTask.latitude,
                        activeTask.longitude,
                        activeTask.alamat
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto sm:flex-1 inline-flex items-center justify-center gap-2 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-xs h-11 px-4 rounded-lg shadow-sm whitespace-nowrap active:scale-[0.98]"
                    >
                      <NavigationArrow size={16} weight="fill" aria-hidden="true" />
                      <span>Buka Rute di Google Maps</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleSelectTask(activeTask, 'TUGAS')}
                      className="inline-flex items-center justify-center gap-1.5 bg-[#f8fafc] border border-[#cbd5e1] hover:bg-slate-100 text-xs font-bold text-[#0f2342] h-11 px-4 rounded-lg cursor-pointer whitespace-nowrap active:scale-[0.98]"
                    >
                      <span>Proses Tugas</span>
                      <ArrowRight size={14} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <section className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3 mb-4">
                <h2 className="font-bold text-[#0f2342] text-base">Daftar Pemberhentian Hari Ini</h2>
                <span className="text-xs font-semibold text-[#64748b] tabular-nums">
                  {tasks.length} titik lokasi
                </span>
              </div>

              <ol className="space-y-3">
                {tasks.map((stop, idx) => {
                  const isCurrent = stop.id_pesanan === activeTask.id_pesanan;
                  const done = isTaskDone(stop);
                  return (
                    <li
                      key={stop.id_pesanan}
                      className={`border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition duration-150 ease-out ${
                        isCurrent
                          ? 'border-[#1d56d8] bg-[#eef4ff]/60 shadow-[inset_3px_0_0_#1d56d8]'
                          : 'border-[#e2e8f0] bg-[#f8fafc]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`size-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                            done
                              ? 'bg-emerald-600 text-white'
                              : isCurrent
                              ? 'bg-[#1d56d8] text-white'
                              : 'bg-white border border-[#cbd5e1] text-[#0f2342]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <TaskTypeBadge type={stop.jenis_tugas} />
                            <span className="font-bold text-sm text-[#0f2342]">
                              {stop.nama_pelanggan}
                            </span>
                          </div>
                          <p className="text-xs text-[#475569]">{stop.alamat}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSelectTask(stop, 'RUTE')}
                          className={`border text-xs font-semibold h-9 px-3 rounded-lg cursor-pointer active:scale-[0.98] ${
                            isCurrent
                              ? 'bg-[#eef4ff] border-[#c7dafc] text-[#1d56d8]'
                              : 'bg-white border-[#cbd5e1] hover:bg-slate-100 text-[#0f2342]'
                          }`}
                        >
                          {isCurrent ? 'Titik Aktif' : 'Fokus Peta'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        ) : (
          <div className="bg-white border border-[#dce5f0] rounded-2xl p-8 text-center space-y-3 shadow-[var(--shadow-card)]">
            <MapTrifold size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-[#0f2342]">Belum ada titik rute hari ini</p>
          </div>
        )
      )}

      {/* =========================================================================
          PROFIL KURIR
      ========================================================================== */}
      {!isDoneView && kurirTab === 'PROFIL' && (
        <div className="animate-enter bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] max-w-xl space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-[#e2e8f0]">
            <div className="size-12 rounded-xl bg-[#0f2342] text-white font-bold flex items-center justify-center text-base shrink-0">
              {kurirDisplayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-[#0f2342] text-base truncate">
                {kurirDisplayName}
              </h2>
              <p className="font-mono text-xs text-[#64748b] truncate">
                {currentUser?.email && currentUser.email !== kurirDisplayName
                  ? `${currentUser.email} · ID: ${currentUser?.user_id || '-'}`
                  : `ID: ${currentUser?.user_id || '-'}`}
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#e2e8f0] text-xs sm:text-sm">
            <div className="flex justify-between items-center gap-4 py-3">
              <span className="text-[#64748b]">Status Kerja Saat Ini</span>
              <button
                type="button"
                disabled={isTogglingActive}
                onClick={() => void handleToggleActiveStatus()}
                className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer active:scale-[0.98] ${
                  kurirIsActive
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                {kurirIsActive ? 'Aktif Bekerja (Klik untuk Nonaktif)' : 'Nonaktif (Klik untuk Aktif)'}
              </button>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <span className="text-[#64748b]">Tugas Hari Ini</span>
              <span className="font-bold text-[#0f2342] tabular-nums">
                {totalCount} tugas ({activeCount} aktif · {completedCount} selesai)
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3">
              <span className="text-[#64748b] shrink-0">Outlet Asal</span>
              <div className="flex items-center justify-between sm:justify-end gap-2.5 min-w-0">
                <span className="font-medium text-[#0f2342] truncate">
                  {OUTLET_INFO.shortAddress}
                </span>
                <a
                  href={buildGoogleMapsDirectionsUrl(OUTLET_INFO.lat, OUTLET_INFO.lng, OUTLET_INFO.fullAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d56d8] hover:underline shrink-0"
                >
                  <span>Buka Maps</span>
                  <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#e2e8f0]">
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer active:scale-[0.98] disabled:opacity-60"
            >
              <SignOut size={16} weight="bold" aria-hidden="true" />
              <span>{isLoggingOut ? 'Keluar...' : 'Keluar dari Akun'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
