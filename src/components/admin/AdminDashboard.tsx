'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowCounterClockwise,
  ArrowUpRight,
  Check,
  CheckCircle,
  CircleNotch,
  Clock,
  Copy,
  CurrencyCircleDollar,
  MagnifyingGlass,
  MapPin,
  Package,
  PencilSimple,
  Plus,
  Receipt,
  SignOut,
  Tag,
  Trash,
  TrendUp,
  Truck,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/lib/api/client';
import { getKurirList } from '@/lib/api/kurir.api';
import { getLaporanKeuangan } from '@/lib/api/laporan.api';
import {
  createLayanan,
  deleteLayanan,
  getLayananList,
  updateLayanan,
} from '@/lib/api/layanan.api';
import {
  createPengeluaran,
  getPengeluaranList,
  getRingkasanLogistik,
} from '@/lib/api/pengeluaran.api';
import { getPesananList, updatePesananStatusAdmin } from '@/lib/api/pesanan.api';
import {
  confirmCashierPayment,
  getTransaksiByPesananId,
  syncMidtransStatus,
} from '@/lib/api/transaksi.api';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  formatDateID,
  formatDateTimeID,
  formatRupiah,
  formatShortId,
  getCurrentDateInputValue,
  getCurrentMonthParam,
  parseDecimal,
} from '@/lib/format';
import { OUTLET_INFO } from '@/lib/outlet';
import {
  ADMIN_STATUS_OPTIONS,
  getOrderStatusMeta,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  isCashPaymentMethod,
  ORDER_FILTER_STATUSES,
  PENGELUARAN_KATEGORI_META,
} from '@/lib/status';
import {
  adminServiceSchema,
  AdminServiceFormValues,
  pengeluaranSchema,
  PengeluaranFormValues,
} from '@/lib/validations';
import {
  KurirItem,
  LaporanKeuangan,
  Layanan,
  PaginationMeta,
  PengeluaranItem,
  PengeluaranKategori,
  PesananItem,
  RingkasanLogistik,
  StatusPesanan,
  TransaksiInfo,
} from '@/types';

const CONTROL_TRANSITION = 'transition duration-150 ease-out';
const BUTTON_PRESS = 'active:scale-[0.98]';

function getMonthDateRange(bulan: string): {
  start_date?: string;
  end_date?: string;
} {
  const match = /^(\d{4})-(\d{2})$/.exec(bulan.trim());
  if (!match) return {};
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isFinite(year) || month < 1 || month > 12) return {};
  const lastDay = new Date(year, month, 0).getDate();
  return {
    start_date: `${match[1]}-${match[2]}-01`,
    end_date: `${match[1]}-${match[2]}-${String(lastDay).padStart(2, '0')}`,
  };
}

export default function AdminDashboard() {
  'use no memo';

  const { adminTab, isLoggingOut, logout, showToast } = useApp();

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trxCacheRef = useRef<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Orders & Couriers State
  const [orders, setOrders] = useState<PesananItem[]>([]);
  const [ordersPagination, setOrdersPagination] = useState<PaginationMeta | null>(null);
  const [allOrdersSummary, setAllOrdersSummary] = useState<PesananItem[]>([]);
  const [allOrdersTotal, setAllOrdersTotal] = useState<number>(0);
  const [ordersPage, setOrdersPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [couriers, setCouriers] = useState<KurirItem[]>([]);

  // Order Status & Courier Assignment Modal
  const [editingOrder, setEditingOrder] = useState<PesananItem | null>(null);
  const [nextOrderStatus, setNextOrderStatus] = useState<StatusPesanan>('diterima');
  const [selectedKurirJemput, setSelectedKurirJemput] = useState('');
  const [selectedKurirAntar, setSelectedKurirAntar] = useState('');
  const [actualWeightInput, setActualWeightInput] = useState('');
  const [isUpdatingOrderStatus, setIsUpdatingOrderStatus] = useState(false);

  // Cashier Payment Confirmation Modal
  const cashierFetchSeqRef = useRef(0);
  const [cashierOrder, setCashierOrder] = useState<PesananItem | null>(null);
  const [transaksiIdInput, setTransaksiIdInput] = useState('');
  const [cashierMethod, setCashierMethod] = useState<'tunai_counter' | 'cod'>('tunai_counter');
  const [cashierCatatan, setCashierCatatan] = useState('Pelunasan tunai di kasir laundry');
  const [isConfirmingCashier, setIsConfirmingCashier] = useState(false);
  const [isSyncingMidtrans, setIsSyncingMidtrans] = useState(false);
  const [isLoadingCashierTrx, setIsLoadingCashierTrx] = useState(false);
  const [cashierTrxInfo, setCashierTrxInfo] = useState<TransaksiInfo | null>(null);
  const [cashierTrxError, setCashierTrxError] = useState<string | null>(null);
  const [showManualTrxInput, setShowManualTrxInput] = useState(false);

  // Services CRUD State
  const [services, setServices] = useState<Layanan[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Layanan | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<Layanan | null>(null);
  const [isSavingService, setIsSavingService] = useState(false);
  const [isDeletingService, setIsDeletingService] = useState(false);

  const serviceForm = useForm<AdminServiceFormValues>({
    resolver: zodResolver(adminServiceSchema),
    defaultValues: {
      jenis_layanan: '',
      tarif: 8000,
    },
  });

  // Ongkir & Pengeluaran Logistik State
  const [selectedBulanOngkir, setSelectedBulanOngkir] = useState(getCurrentMonthParam);
  const [ringkasanLogistik, setRingkasanLogistik] = useState<RingkasanLogistik | null>(null);
  const [pengeluaranList, setPengeluaranList] = useState<PengeluaranItem[]>([]);
  const [pengeluaranPagination, setPengeluaranPagination] = useState<PaginationMeta | null>(null);
  const [pengeluaranPage, setPengeluaranPage] = useState(1);
  const [pengeluaranKategoriFilter, setPengeluaranKategoriFilter] = useState('ALL');
  const [isLoadingLogistik, setIsLoadingLogistik] = useState(false);
  const [logistikError, setLogistikError] = useState<string | null>(null);
  const [isSavingPengeluaran, setIsSavingPengeluaran] = useState(false);

  const pengeluaranForm = useForm<PengeluaranFormValues>({
    resolver: zodResolver(pengeluaranSchema),
    defaultValues: {
      kategori: 'bensin_kurir',
      deskripsi: '',
      nominal: 50000,
      tanggal: getCurrentDateInputValue(),
    },
  });

  // Laporan Keuangan & Transaksi State
  const [selectedBulanLaporan, setSelectedBulanLaporan] = useState(getCurrentMonthParam);
  const [laporan, setLaporan] = useState<LaporanKeuangan | null>(null);
  const [trxByOrderId, setTrxByOrderId] = useState<Record<string, TransaksiInfo>>({});
  const [isLoadingLaporan, setIsLoadingLaporan] = useState(false);
  const [laporanError, setLaporanError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyId = (id: string) => {
    navigator.clipboard?.writeText(id);
    setCopiedId(id);
    showToast(`ID ${formatShortId(id)} disalin ke clipboard.`, 'success');
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
  };

  const handleLogout = () => {
    if (isLoggingOut) return;
    void logout();
  };

  const fetchOrdersAndCouriers = useCallback(async (page: number, status: string) => {
    setIsLoadingOrders(true);
    setOrdersError(null);
    const shouldFetchSummary = status !== 'ALL' || page !== 1;
    const [ordersRes, couriersRes, summaryRes] = await Promise.allSettled([
      getPesananList({ page, limit: 20, status }),
      getKurirList(),
      shouldFetchSummary
        ? getPesananList({ page: 1, limit: 50, status: 'ALL' })
        : Promise.resolve(null),
    ]);

    if (ordersRes.status === 'fulfilled') {
      const list = Array.isArray(ordersRes.value.data) ? ordersRes.value.data : [];
      setOrders(list);
      setOrdersPagination(ordersRes.value.meta?.pagination ?? null);
      if (!shouldFetchSummary) {
        setAllOrdersSummary(list);
        setAllOrdersTotal(ordersRes.value.meta?.pagination?.total ?? list.length);
      }
    } else {
      const err = ordersRes.reason;
      setOrdersError(err instanceof ApiError ? err.message : 'Gagal memuat antrean pesanan.');
    }

    if (shouldFetchSummary && summaryRes.status === 'fulfilled' && summaryRes.value) {
      const summaryList = Array.isArray(summaryRes.value.data) ? summaryRes.value.data : [];
      setAllOrdersSummary(summaryList);
      setAllOrdersTotal(summaryRes.value.meta?.pagination?.total ?? summaryList.length);
    }

    if (couriersRes.status === 'fulfilled') {
      setCouriers(Array.isArray(couriersRes.value.data) ? couriersRes.value.data : []);
    }
    setIsLoadingOrders(false);
  }, []);

  const fetchServices = useCallback(async () => {
    setIsLoadingServices(true);
    setServicesError(null);
    try {
      const res = await getLayananList();
      setServices(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setServicesError(err instanceof ApiError ? err.message : 'Gagal memuat daftar layanan.');
    } finally {
      setIsLoadingServices(false);
    }
  }, []);

  const fetchLogistikData = useCallback(
    async (bulan: string, kategori: string, page: number) => {
      setIsLoadingLogistik(true);
      setLogistikError(null);
      const { start_date, end_date } = getMonthDateRange(bulan);
      const [ringkasanRes, listRes] = await Promise.allSettled([
        getRingkasanLogistik(bulan),
        getPengeluaranList({ start_date, end_date, kategori, page, limit: 10 }),
      ]);

      let nextErr: string | null = null;
      if (ringkasanRes.status === 'fulfilled') {
        setRingkasanLogistik(ringkasanRes.value.data);
      } else {
        const err = ringkasanRes.reason;
        nextErr = err instanceof ApiError ? err.message : 'Gagal memuat ringkasan logistik.';
      }

      if (listRes.status === 'fulfilled') {
        setPengeluaranList(Array.isArray(listRes.value.data) ? listRes.value.data : []);
        setPengeluaranPagination(listRes.value.meta?.pagination ?? null);
      } else if (!nextErr) {
        const err = listRes.reason;
        nextErr = err instanceof ApiError ? err.message : 'Gagal memuat daftar pengeluaran.';
      }
      setLogistikError(nextErr);
      setIsLoadingLogistik(false);
    },
    []
  );

  const fetchLaporan = useCallback(async (bulan: string) => {
    setIsLoadingLaporan(true);
    setLaporanError(null);
    try {
      const res = await getLaporanKeuangan(bulan);
      setLaporan(res.data);
    } catch (err) {
      setLaporanError(err instanceof ApiError ? err.message : 'Gagal memuat laporan keuangan.');
    } finally {
      setIsLoadingLaporan(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void fetchOrdersAndCouriers(ordersPage, statusFilter);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchOrdersAndCouriers, ordersPage, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void fetchServices();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchServices]);

  useEffect(() => {
    if (adminTab !== 'ONGKIR') return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void fetchLogistikData(selectedBulanOngkir, pengeluaranKategoriFilter, pengeluaranPage);
    });
    return () => {
      cancelled = true;
    };
  }, [adminTab, fetchLogistikData, selectedBulanOngkir, pengeluaranKategoriFilter, pengeluaranPage]);

  useEffect(() => {
    if (adminTab !== 'LAPORAN') return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void fetchLaporan(selectedBulanLaporan);
    });
    return () => {
      cancelled = true;
    };
  }, [adminTab, fetchLaporan, selectedBulanLaporan]);

  const monthlyReportOrders = useMemo(
    () =>
      allOrdersSummary.filter(
        (ord) => ord.created_at?.slice(0, 7) === selectedBulanLaporan
      ),
    [allOrdersSummary, selectedBulanLaporan]
  );

  useEffect(() => {
    const sourceList =
      adminTab === 'ORDER_MASUK'
        ? orders
        : adminTab === 'LAPORAN'
        ? monthlyReportOrders
        : [];
    if (sourceList.length === 0) return;

    const targets = sourceList
      .filter(
        (ord) =>
          !ord.status_pembayaran &&
          !ord.transaksi &&
          !trxCacheRef.current.has(ord.id_pesanan)
      )
      .slice(0, 20);
    if (targets.length === 0) return;

    for (const ord of targets) {
      trxCacheRef.current.add(ord.id_pesanan);
    }

    let cancelled = false;
    const loadTransactionsBatch = async () => {
      const results = await Promise.allSettled(
        targets.map(async (ord) => {
          const res = await getTransaksiByPesananId(ord.id_pesanan);
          return [ord.id_pesanan, res.data] as const;
        })
      );
      if (cancelled) return;

      const nextMap: Record<string, TransaksiInfo> = {};
      for (const r of results) {
        if (r.status === 'fulfilled' && r.value[1]) {
          nextMap[r.value[0]] = r.value[1];
        }
      }
      if (Object.keys(nextMap).length > 0) {
        setTrxByOrderId((prev) => ({ ...prev, ...nextMap }));
      }
    };

    void loadTransactionsBatch();
    return () => {
      cancelled = true;
    };
  }, [adminTab, orders, monthlyReportOrders]);

  const closeCashierModal = useCallback(() => {
    cashierFetchSeqRef.current += 1;
    setCashierOrder(null);
    setIsLoadingCashierTrx(false);
    setCashierTrxInfo(null);
    setCashierTrxError(null);
    setShowManualTrxInput(false);
  }, []);

  useEffect(() => {
    if (!isServiceModalOpen && !serviceToDelete && !editingOrder && !cashierOrder) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsServiceModalOpen(false);
        setServiceToDelete(null);
        setEditingOrder(null);
        closeCashierModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isServiceModalOpen, serviceToDelete, editingOrder, cashierOrder, closeCashierModal]);

  const courierNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const k of couriers) {
      map.set(k.id_user, k.nama_lengkap);
    }
    return map;
  }, [couriers]);

  const orderKpis = useMemo(() => {
    let awaiting = 0;
    let inProgress = 0;
    let completed = 0;
    for (const o of allOrdersSummary) {
      if (o.status_pesanan === 'menunggu_penjemputan' || o.status_pesanan === 'dijemput') {
        awaiting += 1;
      } else if (
        o.status_pesanan === 'diterima' ||
        o.status_pesanan === 'diproses' ||
        o.status_pesanan === 'siap_diantar' ||
        o.status_pesanan === 'sedang_diantar'
      ) {
        inProgress += 1;
      } else if (o.status_pesanan === 'selesai') {
        completed += 1;
      }
    }
    return {
      total: allOrdersTotal || allOrdersSummary.length,
      awaiting,
      inProgress,
      completed,
    };
  }, [allOrdersSummary, allOrdersTotal]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (ord) =>
        ord.id_pesanan.toLowerCase().includes(q) ||
        (ord.nama_pelanggan || '').toLowerCase().includes(q) ||
        (ord.no_telp || '').toLowerCase().includes(q) ||
        ord.jenis_cucian.toLowerCase().includes(q) ||
        (ord.alamat_jemput || '').toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  const financeBars = useMemo(() => {
    const income = parseDecimal(laporan?.total_pemasukan);
    const expense = parseDecimal(laporan?.total_pengeluaran);
    const peak = Math.max(income, expense, 1);
    return {
      incomePct: Math.round((income / peak) * 100),
      expensePct: Math.round((expense / peak) * 100),
    };
  }, [laporan]);

  const openOrderStatusModal = (ord: PesananItem) => {
    setEditingOrder(ord);
    setNextOrderStatus(ord.status_pesanan);
    setSelectedKurirJemput(ord.id_kurir_jemput || ord.kurir_jemput?.id_user || '');
    setSelectedKurirAntar(ord.id_kurir_antar || ord.kurir_antar?.id_user || '');
    setActualWeightInput(typeof ord.berat === 'number' ? String(ord.berat) : '');
  };

  const handleSaveOrderStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder || isUpdatingOrderStatus) return;
    setIsUpdatingOrderStatus(true);
    try {
      const parsedWeight = Number(actualWeightInput);
      const res = await updatePesananStatusAdmin(editingOrder.id_pesanan, {
        status_pesanan: nextOrderStatus,
        ...(selectedKurirAntar ? { id_kurir_antar: selectedKurirAntar } : {}),
        ...(selectedKurirJemput ? { id_kurir_jemput: selectedKurirJemput } : {}),
        ...(actualWeightInput.trim() && Number.isFinite(parsedWeight) && parsedWeight > 0
          ? { berat: parsedWeight }
          : {}),
      });
      showToast(
        res.message ||
          `Status pesanan diperbarui ke ${getOrderStatusMeta(nextOrderStatus).label}.`,
        'success'
      );
      setEditingOrder(null);
      await fetchOrdersAndCouriers(ordersPage, statusFilter);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Gagal memperbarui status pesanan.',
        'error'
      );
    } finally {
      setIsUpdatingOrderStatus(false);
    }
  };

  const openCashierModal = (ord: PesananItem) => {
    const seq = ++cashierFetchSeqRef.current;
    setCashierOrder(ord);
    setCashierMethod('tunai_counter');
    setCashierCatatan('Pelunasan tunai di kasir laundry');
    setCashierTrxError(null);
    setShowManualTrxInput(false);

    const cachedTrx = ord.transaksi ?? trxByOrderId[ord.id_pesanan] ?? null;
    const preloadedTrxId = cachedTrx?.id_transaksi || ord.id_transaksi || '';
    if (preloadedTrxId) {
      setTransaksiIdInput(preloadedTrxId);
      setCashierTrxInfo(cachedTrx);
      setIsLoadingCashierTrx(false);
      if (cachedTrx?.metode_pembayaran === 'cod') {
        setCashierMethod('cod');
      }
      return;
    }

    setTransaksiIdInput('');
    setCashierTrxInfo(null);
    setIsLoadingCashierTrx(true);

    void (async () => {
      try {
        const res = await getTransaksiByPesananId(ord.id_pesanan);
        if (cashierFetchSeqRef.current !== seq) return;
        setTransaksiIdInput(res.data.id_transaksi);
        setCashierTrxInfo(res.data);
        trxCacheRef.current.add(ord.id_pesanan);
        setTrxByOrderId((prev) => ({ ...prev, [ord.id_pesanan]: res.data }));
        if (res.data.metode_pembayaran === 'cod') {
          setCashierMethod('cod');
        }
      } catch (err) {
        if (cashierFetchSeqRef.current !== seq) return;
        setCashierTrxError(
          err instanceof ApiError
            ? err.message
            : 'Gagal memuat data transaksi otomatis. Anda masih dapat memasukkan UUID secara manual.'
        );
      } finally {
        if (cashierFetchSeqRef.current === seq) {
          setIsLoadingCashierTrx(false);
        }
      }
    })();
  };

  const handleConfirmCashier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isConfirmingCashier) return;
    if (!transaksiIdInput.trim()) {
      showToast('ID Transaksi wajib diisi.', 'error');
      return;
    }
    setIsConfirmingCashier(true);
    try {
      const targetOrderId = cashierOrder?.id_pesanan;
      const res = await confirmCashierPayment(transaksiIdInput.trim(), {
        metode_pembayaran: cashierMethod,
        catatan: cashierCatatan.trim() || undefined,
      });
      if (targetOrderId) {
        trxCacheRef.current.delete(targetOrderId);
        setTrxByOrderId((prev) => ({
          ...prev,
          [targetOrderId]: {
            ...(prev[targetOrderId] ?? {
              id_transaksi: res.data.id_transaksi,
              nominal: cashierOrder?.total_harga ?? '0',
            }),
            id_transaksi: res.data.id_transaksi,
            status_pembayaran: res.data.status_pembayaran,
            waktu_bayar: res.data.waktu_bayar,
            metode_pembayaran: cashierMethod,
          },
        }));
      }
      showToast(res.message || 'Pembayaran kasir berhasil dikonfirmasi.', 'success');
      closeCashierModal();
      await fetchOrdersAndCouriers(ordersPage, statusFilter);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Gagal mengonfirmasi pembayaran kasir.',
        'error'
      );
    } finally {
      setIsConfirmingCashier(false);
    }
  };

  const handleSyncMidtransAdmin = async () => {
    const targetTrxId = cashierTrxInfo?.id_transaksi || transaksiIdInput.trim();
    if (!targetTrxId || isSyncingMidtrans) return;
    setIsSyncingMidtrans(true);
    setCashierTrxError(null);
    try {
      const res = await syncMidtransStatus(targetTrxId);
      const updatedTrx = res.data;
      setCashierTrxInfo(updatedTrx);
      setTransaksiIdInput(updatedTrx.id_transaksi);
      if (cashierOrder?.id_pesanan) {
        setTrxByOrderId((prev) => ({
          ...prev,
          [cashierOrder.id_pesanan]: updatedTrx,
        }));
      }
      const statusLabel = getPaymentStatusMeta(updatedTrx.status_pembayaran).label;
      showToast(`Status Midtrans disinkronkan: ${statusLabel}.`, 'success');
      await fetchOrdersAndCouriers(ordersPage, statusFilter);
    } catch (err) {
      const msg =
        err instanceof ApiError && err.status === 502
          ? 'Transaksi belum tercatat di Midtrans — pelanggan kemungkinan belum memilih metode pembayaran di popup Snap.'
          : err instanceof ApiError
          ? err.message
          : 'Gagal menyinkronkan status dari Midtrans.';
      setCashierTrxError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSyncingMidtrans(false);
    }
  };

  const openAddServiceModal = () => {
    setEditingService(null);
    serviceForm.reset({ jenis_layanan: '', tarif: 8000 });
    setIsServiceModalOpen(true);
  };

  const openEditServiceModal = (srv: Layanan) => {
    setEditingService(srv);
    serviceForm.reset({
      jenis_layanan: srv.jenis_layanan,
      tarif: Number(srv.tarif) || 1000,
    });
    setIsServiceModalOpen(true);
  };

  const handleSaveService = async (data: AdminServiceFormValues) => {
    if (isSavingService) return;
    setIsSavingService(true);
    try {
      if (editingService) {
        const res = await updateLayanan(editingService.id_layanan, {
          jenis_layanan: data.jenis_layanan,
          tarif: data.tarif,
        });
        showToast(res.message || `Layanan "${data.jenis_layanan}" diperbarui.`, 'success');
      } else {
        const res = await createLayanan({
          jenis_layanan: data.jenis_layanan,
          tarif: data.tarif,
        });
        showToast(res.message || `Layanan "${data.jenis_layanan}" ditambahkan.`, 'success');
      }
      setIsServiceModalOpen(false);
      setEditingService(null);
      await fetchServices();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Gagal menyimpan layanan.', 'error');
    } finally {
      setIsSavingService(false);
    }
  };

  const handleConfirmDeleteService = async () => {
    if (!serviceToDelete || isDeletingService) return;
    setIsDeletingService(true);
    try {
      const res = await deleteLayanan(serviceToDelete.id_layanan);
      showToast(res.message || `Layanan "${serviceToDelete.jenis_layanan}" dihapus.`, 'info');
      setServiceToDelete(null);
      await fetchServices();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Gagal menghapus layanan.', 'error');
    } finally {
      setIsDeletingService(false);
    }
  };

  const handleCreatePengeluaran = async (data: PengeluaranFormValues) => {
    if (isSavingPengeluaran) return;
    setIsSavingPengeluaran(true);
    try {
      const isoDate = `${data.tanggal}T00:00:00Z`;
      const res = await createPengeluaran({
        kategori: data.kategori,
        deskripsi: data.deskripsi.trim(),
        nominal: data.nominal,
        tanggal: isoDate,
      });
      showToast(res.message || 'Pengeluaran berhasil dicatat.', 'success');
      pengeluaranForm.reset({
        kategori: data.kategori,
        deskripsi: '',
        nominal: 50000,
        tanggal: getCurrentDateInputValue(),
      });
      if (pengeluaranPage !== 1) {
        setPengeluaranPage(1);
      } else {
        await fetchLogistikData(selectedBulanOngkir, pengeluaranKategoriFilter, 1);
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Gagal mencatat pengeluaran.', 'error');
    } finally {
      setIsSavingPengeluaran(false);
    }
  };

  const isOrdersTab = adminTab === 'ORDER_MASUK';

  return (
    <div className="flex-1 flex flex-col min-h-full p-4 sm:p-6 lg:p-8 gap-6">
      <header className="no-print flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#0f2342] leading-tight">
            {isOrdersTab && 'Order Masuk & Penugasan'}
            {adminTab === 'LAYANAN' && 'Layanan & Harga'}
            {adminTab === 'ONGKIR' && 'Ongkos Kirim & Biaya Logistik'}
            {adminTab === 'LAPORAN' && 'Laporan Keuangan & Transaksi'}
          </h1>
          <p className="text-sm text-[#475569]">
            {isOrdersTab && 'Pantau antrean pesanan, konfirmasi pembayaran kasir, dan tugaskan kurir.'}
            {adminTab === 'LAYANAN' && 'Kelola katalog paket layanan dan tarif per kg.'}
            {adminTab === 'ONGKIR' && 'Catat pengeluaran bensin dan tenaga kurir sebagai acuan ongkir bulanan.'}
            {adminTab === 'LAPORAN' && 'Analisis laba rugi bulanan serta rekapitulasi transaksi.'}
          </p>
        </div>

        <div className="md:hidden shrink-0">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleLogout}
            aria-label="Keluar dari akun"
            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-[#e2e8f0] bg-white hover:border-red-200 hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-[#475569] cursor-pointer ${CONTROL_TRANSITION} ${BUTTON_PRESS}`}
          >
            <SignOut size={16} weight="bold" aria-hidden="true" />
            <span>{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>
          </button>
        </div>
      </header>

      {/* =========================================================================
          TAB 1: ORDER MASUK
      ========================================================================== */}
      {isOrdersTab && (
        <div className="animate-enter flex flex-col gap-5">
          <section
            aria-label="Ringkasan antrean pesanan"
            className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
          >
            <div className="bg-white border border-[#dce5f0] rounded-xl p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#64748b]">Total Antrean</span>
                <span className="size-8 rounded-lg bg-[#eef4ff] text-[#1d56d8] flex items-center justify-center">
                  <Package size={16} weight="duotone" aria-hidden="true" />
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0f2342] mt-2 tabular-nums">{orderKpis.total}</p>
              <p className="text-[11px] text-[#64748b] mt-0.5">Pesanan tercatat</p>
            </div>

            <div className="bg-white border border-[#dce5f0] rounded-xl p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#64748b]">Tahap Jemput</span>
                <span className="size-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock size={16} weight="duotone" aria-hidden="true" />
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0f2342] mt-2 tabular-nums">{orderKpis.awaiting}</p>
              <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums">
                {allOrdersTotal > allOrdersSummary.length
                  ? `Dari ${allOrdersSummary.length} order terbaru`
                  : 'Menunggu & dijemput'}
              </p>
            </div>

            <div className="bg-white border border-[#dce5f0] rounded-xl p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#64748b]">Dalam Proses</span>
                <span className="size-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Truck size={16} weight="duotone" aria-hidden="true" />
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#1d56d8] mt-2 tabular-nums">{orderKpis.inProgress}</p>
              <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums">
                {allOrdersTotal > allOrdersSummary.length
                  ? `Dari ${allOrdersSummary.length} order terbaru`
                  : 'Diterima s/d diantar'}
              </p>
            </div>

            <div className="bg-white border border-[#dce5f0] rounded-xl p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#64748b]">Selesai</span>
                <span className="size-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle size={16} weight="duotone" aria-hidden="true" />
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0f2342] mt-2 tabular-nums">{orderKpis.completed}</p>
              <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums">
                {allOrdersTotal > allOrdersSummary.length
                  ? `Dari ${allOrdersSummary.length} order terbaru`
                  : 'Pesanan tuntas'}
              </p>
            </div>
          </section>

          <section className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
            <div className="flex flex-col gap-3 pb-4 border-b border-[#e2e8f0]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full sm:max-w-sm">
                  <MagnifyingGlass
                    size={16}
                    weight="bold"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    placeholder="Cari ID, pelanggan, jenis cucian..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full bg-[#f8fafc] focus:bg-white border border-[#cbd5e1] focus:border-[#1d56d8] rounded-lg pl-9 pr-8 py-2 text-xs text-[#0f2342] ${CONTROL_TRANSITION}`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748b] hover:text-[#0f2342] cursor-pointer"
                    >
                      <X size={14} weight="bold" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isLoadingOrders}
                  onClick={() => void fetchOrdersAndCouriers(ordersPage, statusFilter)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3.5 h-9 text-xs font-semibold text-[#0f2342] hover:bg-[#eef4ff] hover:text-[#1d56d8] hover:border-[#c7dafc] cursor-pointer ${BUTTON_PRESS}`}
                >
                  <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status pesanan">
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setOrdersPage(1);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition duration-150 ease-out active:scale-[0.98] ${
                    statusFilter === 'ALL'
                      ? 'bg-[#1d56d8] text-white shadow-2xs'
                      : 'bg-[#f8fafc] text-[#475569] border border-[#e2e8f0] hover:bg-white'
                  }`}
                >
                  Semua
                </button>
                {ORDER_FILTER_STATUSES.map((st) => {
                  const meta = getOrderStatusMeta(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st);
                        setOrdersPage(1);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition duration-150 ease-out active:scale-[0.98] ${
                        statusFilter === st
                          ? 'bg-[#1d56d8] text-white shadow-2xs'
                          : 'bg-[#f8fafc] text-[#475569] border border-[#e2e8f0] hover:bg-white'
                      }`}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {ordersError && (
              <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2">
                <WarningCircle size={16} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
                <span>{ordersError}</span>
              </div>
            )}

            {isLoadingOrders ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] animate-pulse" />
                ))}
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-6 py-10 text-center space-y-2">
                <Package size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
                <p className="text-sm font-bold text-[#0f2342]">Tidak ada pesanan ditemukan</p>
                <p className="text-xs text-[#64748b]">
                  Coba ubah filter status atau kata kunci pencarian Anda.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {filteredOrders.map((ord) => {
                    const meta = getOrderStatusMeta(ord.status_pesanan);
                    const payStatus =
                      ord.status_pembayaran ||
                      ord.transaksi?.status_pembayaran ||
                      trxByOrderId[ord.id_pesanan]?.status_pembayaran;
                    const payMeta = payStatus ? getPaymentStatusMeta(payStatus) : null;
                    return (
                      <article
                        key={ord.id_pesanan}
                        className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => handleCopyId(ord.id_pesanan)}
                              className="inline-flex items-center gap-1 font-mono font-bold text-[#0f2342] bg-white border border-[#e2e8f0] px-2 py-0.5 rounded cursor-pointer"
                            >
                              <span>{formatShortId(ord.id_pesanan)}</span>
                              {copiedId === ord.id_pesanan ? (
                                <Check size={14} weight="bold" className="text-emerald-600" aria-hidden="true" />
                              ) : (
                                <Copy size={14} weight="bold" className="text-[#64748b]" aria-hidden="true" />
                              )}
                            </button>
                            <p className="text-[#64748b] tabular-nums mt-1">{formatDateTimeID(ord.created_at)}</p>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full font-semibold shrink-0 ${meta.badgeClass}`}>
                            {meta.shortLabel}
                          </span>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-semibold text-[#0f2342]">{ord.jenis_cucian}</span>
                          <div className="flex items-center gap-2">
                            {payMeta && (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${payMeta.badgeClass}`}>
                                {payMeta.shortLabel}
                              </span>
                            )}
                            <span className="font-extrabold text-[#1d56d8] tabular-nums">
                              {formatRupiah(ord.total_harga)}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => openOrderStatusModal(ord)}
                            className="flex-1 bg-[#1d56d8] text-white font-semibold h-9 rounded-lg cursor-pointer active:scale-[0.98]"
                          >
                            Status & Kurir
                          </button>
                          <button
                            type="button"
                            onClick={() => openCashierModal(ord)}
                            className="bg-white border border-[#cbd5e1] text-[#0f2342] font-semibold px-3.5 h-9 rounded-lg cursor-pointer active:scale-[0.98]"
                          >
                            Kasir
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="hidden md:block border border-[#e2e8f0] rounded-xl overflow-hidden">
                  <table className="w-full table-fixed text-left text-xs">
                    <thead className="bg-[#f8fafc] text-[#0f2342] font-bold border-b border-[#e2e8f0]">
                      <tr>
                        <th className="w-[18%] py-3 px-2.5">ID & Waktu</th>
                        <th className="w-[31%] py-3 px-2.5">Cucian & Kurir</th>
                        <th className="w-[12%] py-3 px-2.5">Total</th>
                        <th className="w-[17%] py-3 px-2.5">Status</th>
                        <th className="w-[22%] py-3 px-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {filteredOrders.map((ord) => {
                        const meta = getOrderStatusMeta(ord.status_pesanan);
                        const payStatus =
                          ord.status_pembayaran ||
                          ord.transaksi?.status_pembayaran ||
                          trxByOrderId[ord.id_pesanan]?.status_pembayaran;
                        const payMeta = payStatus ? getPaymentStatusMeta(payStatus) : null;
                        const kurirJemputNama =
                          ord.kurir_jemput?.nama_lengkap ||
                          (ord.id_kurir_jemput ? courierNameById.get(ord.id_kurir_jemput) : undefined);
                        const kurirAntarNama =
                          ord.kurir_antar?.nama_lengkap ||
                          (ord.id_kurir_antar ? courierNameById.get(ord.id_kurir_antar) : undefined);

                        return (
                          <tr key={ord.id_pesanan} className="hover:bg-[#f8fafc] transition-colors">
                            <td className="py-3 px-2.5 align-top">
                              <button
                                type="button"
                                title={ord.id_pesanan}
                                onClick={() => handleCopyId(ord.id_pesanan)}
                                className="inline-flex items-center gap-1 font-mono font-bold text-[#0f2342] bg-[#f8fafc] hover:bg-[#eef4ff] border border-[#e2e8f0] px-2 py-0.5 rounded cursor-pointer"
                              >
                                <span>{formatShortId(ord.id_pesanan)}</span>
                                {copiedId === ord.id_pesanan ? (
                                  <Check size={14} weight="bold" className="text-emerald-600" aria-hidden="true" />
                                ) : (
                                  <Copy size={14} weight="bold" className="text-[#64748b]" aria-hidden="true" />
                                )}
                              </button>
                              <p className="text-[11px] text-[#64748b] tabular-nums mt-1 truncate">
                                {formatDateTimeID(ord.created_at)}
                              </p>
                            </td>
                            <td className="py-3 px-2.5 align-top">
                              <p className="font-semibold text-[#0f2342] truncate">{ord.jenis_cucian}</p>
                              {(ord.nama_pelanggan || ord.no_telp) && (
                                <p className="text-[11px] text-[#64748b] mt-0.5 tabular-nums truncate">
                                  {ord.nama_pelanggan} {ord.no_telp ? `· ${ord.no_telp}` : ''}
                                </p>
                              )}
                              {(kurirJemputNama || kurirAntarNama) && (
                                <p className="text-[11px] text-[#1d56d8] font-medium mt-0.5 truncate">
                                  {kurirJemputNama ? `Jemput: ${kurirJemputNama}` : ''}
                                  {kurirJemputNama && kurirAntarNama ? ' · ' : ''}
                                  {kurirAntarNama ? `Antar: ${kurirAntarNama}` : ''}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-2.5 align-top">
                              <span className="block font-extrabold text-[#1d56d8] tabular-nums whitespace-nowrap">
                                {formatRupiah(ord.total_harga)}
                              </span>
                              {payMeta && (
                                <span
                                  className={`inline-flex mt-1 px-2 py-0.5 rounded-full font-semibold text-[10px] whitespace-nowrap ${payMeta.badgeClass}`}
                                >
                                  {payMeta.shortLabel}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-2.5 align-top">
                              <span
                                title={meta.label}
                                className={`inline-flex px-2 py-1 rounded-full font-semibold whitespace-nowrap text-[11px] ${meta.badgeClass}`}
                              >
                                {meta.shortLabel}
                              </span>
                            </td>
                            <td className="py-3 px-2.5 align-top text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openOrderStatusModal(ord)}
                                  className="inline-flex items-center gap-1 bg-[#eef4ff] hover:bg-blue-100 border border-[#c7dafc] text-[#1d56d8] font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer active:scale-[0.98]"
                                >
                                  <PencilSimple size={14} weight="bold" aria-hidden="true" />
                                  <span>Status</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openCashierModal(ord)}
                                  className="inline-flex items-center gap-1 bg-white hover:bg-emerald-50 border border-[#cbd5e1] hover:border-emerald-300 text-[#0f2342] hover:text-emerald-800 font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer active:scale-[0.98]"
                                >
                                  <CurrencyCircleDollar size={14} weight="bold" aria-hidden="true" />
                                  <span>Kasir</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {ordersPagination && ordersPagination.total_pages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-[#e2e8f0] text-xs">
                <span className="text-[#64748b] tabular-nums">
                  Halaman {ordersPagination.page} dari {ordersPagination.total_pages} ({ordersPagination.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={ordersPage <= 1 || isLoadingOrders}
                    onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
                    className="px-3 h-8 rounded-lg border border-[#e2e8f0] bg-white font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={ordersPage >= ordersPagination.total_pages || isLoadingOrders}
                    onClick={() => setOrdersPage((p) => p + 1)}
                    className="px-3 h-8 rounded-lg border border-[#e2e8f0] bg-white font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* =========================================================================
          TAB 2: LAYANAN & HARGA (CRUD)
      ========================================================================== */}
      {adminTab === 'LAYANAN' && (
        <section className="animate-enter bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-5">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-4 border-b border-[#e2e8f0]">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-[#0f2342] text-base">Katalog Layanan & Tarif</h2>
                <span className="rounded-lg bg-[#eef4ff] border border-[#c7dafc] px-2 py-0.5 text-[11px] font-bold text-[#1d56d8] tabular-nums">
                  {services.length} Layanan
                </span>
              </div>
              <p className="text-xs text-[#64748b] mt-0.5">
                Tarif yang diatur di sini tampil langsung pada halaman pemesanan pelanggan.
              </p>
            </div>

            <button
              type="button"
              onClick={openAddServiceModal}
              className="bg-[#1d56d8] hover:bg-[#1646b8] text-white font-bold text-xs h-10 px-4 rounded-lg inline-flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap active:scale-[0.98]"
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              <span>Tambah Layanan</span>
            </button>
          </div>

          {servicesError && (
            <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2">
              <WarningCircle size={16} weight="fill" className="text-red-600 shrink-0" aria-hidden="true" />
              <span>{servicesError}</span>
            </div>
          )}

          {isLoadingServices ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-36 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] animate-pulse" />
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-6 py-12 text-center space-y-2">
              <Tag size={32} weight="duotone" className="text-[#1d56d8] mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-[#0f2342]">Belum ada layanan terdaftar</p>
              <button
                type="button"
                onClick={openAddServiceModal}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#1d56d8] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Plus size={14} weight="bold" aria-hidden="true" />
                <span>Tambah Layanan Pertama</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {services.map((srv) => (
                <article
                  key={srv.id_layanan}
                  className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] hover:bg-white hover:border-[#cbd5e1] p-5 flex flex-col justify-between gap-4 transition duration-150 ease-out"
                >
                  <div className="space-y-2">
                    <h3 className="font-bold text-sm text-[#0f2342] leading-snug">
                      {srv.jenis_layanan}
                    </h3>
                    <p className="text-xl font-extrabold text-[#1d56d8] tabular-nums">
                      {formatRupiah(srv.tarif)}
                      <span className="text-xs font-medium text-[#64748b]">/kg</span>
                    </p>
                    <p className="font-mono text-[10px] text-[#64748b] truncate">
                      ID: {formatShortId(srv.id_layanan)}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#e2e8f0] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditServiceModal(srv)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 h-9 text-xs font-semibold text-[#0f2342] hover:bg-[#eef4ff] hover:text-[#1d56d8] hover:border-[#c7dafc] cursor-pointer active:scale-[0.98]"
                    >
                      <PencilSimple size={14} weight="bold" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setServiceToDelete(srv)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 h-9 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer active:scale-[0.98]"
                    >
                      <Trash size={14} weight="bold" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* =========================================================================
          TAB 3: ONGKOS KIRIM & BIAYA LOGISTIK
      ========================================================================== */}
      {adminTab === 'ONGKIR' && (
        <div className="animate-enter flex flex-col gap-6">
          <div className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e2e8f0]">
              <div>
                <h2 className="font-bold text-[#0f2342] text-base">
                  Ringkasan Biaya Logistik Kurir Bulanan
                </h2>
                <p className="text-xs text-[#64748b]">
                  Basis perhitungan otomatis ongkos kirim / biaya logistik pesanan
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="ongkir-bulan" className="text-xs font-semibold text-[#475569]">
                  Bulan:
                </label>
                <input
                  id="ongkir-bulan"
                  type="month"
                  value={selectedBulanOngkir}
                  onChange={(e) => setSelectedBulanOngkir(e.target.value)}
                  className="bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0f2342]"
                />
              </div>
            </div>

            {logistikError && (
              <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3 text-xs font-semibold">
                {logistikError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
                <span className="text-xs font-medium text-[#64748b]">Total Biaya Bensin Kurir</span>
                <p className="text-xl font-extrabold text-[#0f2342] mt-1 tabular-nums">
                  {isLoadingLogistik
                    ? '...'
                    : formatRupiah(ringkasanLogistik?.total_biaya_bensin)}
                </p>
              </div>
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
                <span className="text-xs font-medium text-[#64748b]">Total Tenaga / Upah Kurir</span>
                <p className="text-xl font-extrabold text-[#0f2342] mt-1 tabular-nums">
                  {isLoadingLogistik
                    ? '...'
                    : formatRupiah(ringkasanLogistik?.total_biaya_tenaga_kurir)}
                </p>
              </div>
              <div className="bg-[#eef4ff] border border-[#c7dafc] rounded-xl p-4">
                <span className="text-xs font-bold text-[#1d56d8]">Total Biaya Logistik</span>
                <p className="text-xl font-extrabold text-[#1d56d8] mt-1 tabular-nums">
                  {isLoadingLogistik
                    ? '...'
                    : formatRupiah(ringkasanLogistik?.total_biaya_logistik)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={pengeluaranForm.handleSubmit(handleCreatePengeluaran)}
              noValidate
              className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4 text-xs"
            >
              <h2 className="font-bold text-[#0f2342] text-base border-b border-[#e2e8f0] pb-3">
                Catat Pengeluaran Operasional / Kurir
              </h2>

              <div>
                <label htmlFor="peng-kategori" className="block font-bold text-[#0f2342] mb-1.5">
                  Kategori
                </label>
                <select
                  id="peng-kategori"
                  {...pengeluaranForm.register('kategori')}
                  className="w-full bg-[#f8fafc] focus:bg-white border border-[#cbd5e1] focus:border-[#1d56d8] rounded-lg px-3 py-2.5 text-xs font-semibold text-[#0f2342]"
                >
                  <option value="bensin_kurir">Bensin Kurir</option>
                  <option value="tenaga_kurir">Tenaga / Upah Kurir</option>
                  <option value="bahan_laundry">Bahan Laundry</option>
                  <option value="operasional">Operasional Outlet</option>
                </select>
              </div>

              <div>
                <label htmlFor="peng-deskripsi" className="block font-bold text-[#0f2342] mb-1.5">
                  Deskripsi
                </label>
                <input
                  id="peng-deskripsi"
                  type="text"
                  {...pengeluaranForm.register('deskripsi')}
                  placeholder="Contoh: Bensin operasional Kurir Joko"
                  className="w-full bg-[#f8fafc] focus:bg-white border border-[#cbd5e1] focus:border-[#1d56d8] rounded-lg px-3 py-2.5 text-sm text-[#0f2342]"
                />
                {pengeluaranForm.formState.errors.deskripsi && (
                  <p className="text-red-600 mt-1 font-medium">
                    {pengeluaranForm.formState.errors.deskripsi.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="peng-nominal" className="block font-bold text-[#0f2342] mb-1.5">
                    Nominal (Rp)
                  </label>
                  <input
                    id="peng-nominal"
                    type="number"
                    min={1000}
                    step={500}
                    {...pengeluaranForm.register('nominal', { valueAsNumber: true })}
                    className="w-full bg-[#f8fafc] focus:bg-white border border-[#cbd5e1] focus:border-[#1d56d8] rounded-lg px-3 py-2.5 text-sm font-bold text-[#0f2342] tabular-nums"
                  />
                  {pengeluaranForm.formState.errors.nominal && (
                    <p className="text-red-600 mt-1 font-medium">
                      {pengeluaranForm.formState.errors.nominal.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="peng-tanggal" className="block font-bold text-[#0f2342] mb-1.5">
                    Tanggal
                  </label>
                  <input
                    id="peng-tanggal"
                    type="date"
                    {...pengeluaranForm.register('tanggal')}
                    className="w-full bg-[#f8fafc] focus:bg-white border border-[#cbd5e1] focus:border-[#1d56d8] rounded-lg px-3 py-2.5 text-xs font-semibold text-[#0f2342]"
                  />
                  {pengeluaranForm.formState.errors.tanggal && (
                    <p className="text-red-600 mt-1 font-medium">
                      {pengeluaranForm.formState.errors.tanggal.message}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingPengeluaran}
                className="w-full bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-xs h-10 rounded-lg cursor-pointer inline-flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60"
              >
                {isSavingPengeluaran ? (
                  <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden="true" />
                ) : (
                  <Plus size={16} weight="bold" aria-hidden="true" />
                )}
                <span>Simpan Catatan Pengeluaran</span>
              </button>
            </form>

            <div className="bg-white border border-[#dce5f0] rounded-2xl overflow-hidden shadow-[var(--shadow-card)]">
              <div className="bg-[#f8fafc] px-4 py-3 border-b border-[#e2e8f0] flex items-center justify-between text-xs font-bold text-[#0f2342]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={16} weight="fill" className="text-[#1d56d8]" aria-hidden="true" />
                  <span>Cakupan Area Pengiriman (Google Maps)</span>
                </span>
                <a
                  href={buildGoogleMapsDirectionsUrl(OUTLET_INFO.lat, OUTLET_INFO.lng, OUTLET_INFO.fullAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1d56d8] hover:underline inline-flex items-center gap-1"
                >
                  <span>Buka Maps</span>
                  <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                </a>
              </div>
              <div className="px-4 py-2 bg-white border-b border-[#e2e8f0] text-xs text-[#475569]">
                {OUTLET_INFO.fullAddress}
              </div>
              <div className="h-64 bg-slate-100">
                <iframe
                  title="Peta Area Layanan Outlet"
                  src={buildGoogleMapsEmbedUrl(OUTLET_INFO.lat, OUTLET_INFO.lng, OUTLET_INFO.fullAddress)}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e2e8f0]">
              <h2 className="font-bold text-[#0f2342] text-base">Daftar Pengeluaran Tercatat</h2>
              <select
                aria-label="Filter kategori pengeluaran"
                value={pengeluaranKategoriFilter}
                onChange={(e) => {
                  setPengeluaranKategoriFilter(e.target.value);
                  setPengeluaranPage(1);
                }}
                className="bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0f2342]"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="bensin_kurir">Bensin Kurir</option>
                <option value="tenaga_kurir">Tenaga Kurir</option>
                <option value="bahan_laundry">Bahan Laundry</option>
                <option value="operasional">Operasional</option>
              </select>
            </div>

            {pengeluaranList.length === 0 ? (
              <p className="text-xs text-[#64748b] py-6 text-center">
                Belum ada catatan pengeluaran untuk filter ini.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#e2e8f0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8fafc] text-[#0f2342] font-bold border-b border-[#e2e8f0]">
                    <tr>
                      <th className="py-2.5 px-4">Tanggal</th>
                      <th className="py-2.5 px-4">Kategori</th>
                      <th className="py-2.5 px-4">Deskripsi</th>
                      <th className="py-2.5 px-4 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {pengeluaranList.map((item) => {
                      const catMeta =
                        PENGELUARAN_KATEGORI_META[item.kategori as PengeluaranKategori] ?? {
                          label: item.kategori,
                          badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
                        };
                      return (
                        <tr key={item.id_pengeluaran} className="hover:bg-[#f8fafc]">
                          <td className="py-3 px-4 tabular-nums text-[#475569]">
                            {formatDateID(item.tanggal)}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full font-semibold ${catMeta.badgeClass}`}>
                              {catMeta.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#0f2342] font-medium">{item.deskripsi}</td>
                          <td className="py-3 px-4 text-right font-bold text-[#0f2342] tabular-nums">
                            {formatRupiah(item.nominal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {pengeluaranPagination && pengeluaranPagination.total_pages > 1 && (
              <div className="flex items-center justify-between text-xs pt-2">
                <span className="text-[#64748b] tabular-nums">
                  Halaman {pengeluaranPagination.page} dari {pengeluaranPagination.total_pages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pengeluaranPage <= 1}
                    onClick={() => setPengeluaranPage((p) => Math.max(1, p - 1))}
                    className="px-3 h-8 rounded-lg border border-[#e2e8f0] bg-white font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={pengeluaranPage >= pengeluaranPagination.total_pages}
                    onClick={() => setPengeluaranPage((p) => p + 1)}
                    className="px-3 h-8 rounded-lg border border-[#e2e8f0] bg-white font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: LAPORAN KEUANGAN & LAPORAN TRANSAKSI
      ========================================================================== */}
      {adminTab === 'LAPORAN' && (
        <div className="animate-enter flex flex-col gap-6">
          <div className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] print:border-0 print:shadow-none flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e2e8f0]">
              <div>
                <h2 className="font-bold text-[#0f2342] text-base">Laporan Laba Rugi Bulanan</h2>
                <p className="text-xs text-[#64748b]">
                  Perbandingan pemasukan pesanan lunas/selesai terhadap pengeluaran operasional
                </p>
              </div>
              <div className="no-print flex items-center gap-2">
                <label htmlFor="laporan-bulan" className="text-xs font-semibold text-[#475569]">
                  Periode:
                </label>
                <input
                  id="laporan-bulan"
                  type="month"
                  value={selectedBulanLaporan}
                  onChange={(e) => setSelectedBulanLaporan(e.target.value)}
                  className="bg-[#f8fafc] border border-[#cbd5e1] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0f2342]"
                />
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 bg-[#f8fafc] border border-[#cbd5e1] hover:bg-slate-100 text-xs font-semibold text-[#0f2342] px-3 h-8 rounded-lg cursor-pointer active:scale-[0.98]"
                >
                  <Receipt size={14} weight="bold" aria-hidden="true" />
                  <span>Cetak</span>
                </button>
              </div>
            </div>

            {laporanError && (
              <div className="bg-red-50 border border-red-200 text-red-900 rounded-xl p-3 text-xs font-semibold">
                {laporanError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
                <span className="text-xs font-medium text-[#64748b]">Total Pemasukan</span>
                <p className="text-2xl font-extrabold text-emerald-700 mt-1.5 tabular-nums">
                  {isLoadingLaporan ? '...' : formatRupiah(laporan?.total_pemasukan)}
                </p>
              </div>
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
                <span className="text-xs font-medium text-[#64748b]">Total Pengeluaran</span>
                <p className="text-2xl font-extrabold text-red-600 mt-1.5 tabular-nums">
                  {isLoadingLaporan ? '...' : formatRupiah(laporan?.total_pengeluaran)}
                </p>
              </div>
              <div className="bg-[#eef4ff] border border-[#c7dafc] rounded-xl p-4">
                <span className="text-xs font-bold text-[#1d56d8]">Laba Bersih</span>
                <p className="text-2xl font-extrabold text-[#1d56d8] mt-1.5 tabular-nums">
                  {isLoadingLaporan ? '...' : formatRupiah(laporan?.laba_bersih)}
                </p>
              </div>
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#64748b]">Pesanan Selesai</span>
                  <TrendUp size={16} weight="bold" className="text-[#1d56d8]" aria-hidden="true" />
                </div>
                <p className="text-2xl font-extrabold text-[#0f2342] mt-1.5 tabular-nums">
                  {isLoadingLaporan ? '...' : laporan?.total_pesanan_selesai ?? 0}
                </p>
              </div>
            </div>

            {/* Real-Data Income vs Expense Comparison Bar */}
            {!isLoadingLaporan && laporan && (
              <div className="border border-[#e2e8f0] bg-[#f8fafc] rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-[#0f2342]">
                  Proporsi Arus Kas Periode {selectedBulanLaporan}
                </p>
                <div className="space-y-2.5 text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between tabular-nums">
                      <span className="font-semibold text-[#475569]">Pemasukan</span>
                      <span className="font-bold text-emerald-700">
                        {formatRupiah(laporan.total_pemasukan)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: `${financeBars.incomePct}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between tabular-nums">
                      <span className="font-semibold text-[#475569]">Pengeluaran</span>
                      <span className="font-bold text-red-600">
                        {formatRupiah(laporan.total_pengeluaran)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 rounded-full transition-all duration-300"
                        style={{ width: `${financeBars.expensePct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <section className="bg-white border border-[#dce5f0] rounded-2xl p-5 sm:p-6 shadow-[var(--shadow-card)] flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e2e8f0]">
              <div>
                <h2 className="font-bold text-[#0f2342] text-base">Laporan Transaksi Pesanan</h2>
                <p className="text-xs text-[#64748b]">
                  Rekap transaksi pesanan untuk periode {selectedBulanLaporan}
                </p>
              </div>
              <span className="text-xs font-bold text-[#1d56d8] bg-[#eef4ff] border border-[#c7dafc] px-2.5 py-1 rounded-lg tabular-nums">
                {monthlyReportOrders.length} Transaksi ({selectedBulanLaporan})
              </span>
            </div>

            {monthlyReportOrders.length === 0 ? (
              <p className="text-xs text-[#64748b] py-6 text-center">
                Belum ada transaksi tercatat pada periode {selectedBulanLaporan}.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#e2e8f0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f8fafc] text-[#0f2342] font-bold border-b border-[#e2e8f0]">
                    <tr>
                      <th className="py-2.5 px-4">ID Pesanan</th>
                      <th className="py-2.5 px-4">Tanggal</th>
                      <th className="py-2.5 px-4">Jenis Cucian</th>
                      <th className="py-2.5 px-4">Status Pesanan</th>
                      <th className="py-2.5 px-4">Pembayaran</th>
                      <th className="py-2.5 px-4 text-right">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {monthlyReportOrders.map((ord) => {
                      const paymentStatus =
                        ord.status_pembayaran ||
                        ord.transaksi?.status_pembayaran ||
                        trxByOrderId[ord.id_pesanan]?.status_pembayaran;
                      return (
                        <tr key={ord.id_pesanan} className="hover:bg-[#f8fafc]">
                          <td className="py-3 px-4 font-mono font-bold text-[#0f2342]">
                            {formatShortId(ord.id_pesanan)}
                          </td>
                          <td className="py-3 px-4 text-[#475569] tabular-nums">
                            {formatDateTimeID(ord.created_at)}
                          </td>
                          <td className="py-3 px-4 text-[#0f2342]">{ord.jenis_cucian}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full font-semibold ${
                                getOrderStatusMeta(ord.status_pesanan).badgeClass
                              }`}
                            >
                              {getOrderStatusMeta(ord.status_pesanan).shortLabel}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {paymentStatus ? (
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full font-semibold ${
                                  getPaymentStatusMeta(paymentStatus).badgeClass
                                }`}
                              >
                                {getPaymentStatusMeta(paymentStatus).shortLabel}
                              </span>
                            ) : (
                              <span className="text-[#64748b]">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-extrabold text-[#1d56d8] tabular-nums">
                            {formatRupiah(ord.total_harga)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* =========================================================================
          MODAL: UPDATE STATUS & PENUGASAN KURIR
      ========================================================================== */}
      {editingOrder && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingOrder(null);
          }}
          className="fixed inset-0 bg-[#0f2342]/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-order-status-title"
            className="animate-enter bg-white rounded-2xl max-w-md w-full p-5 shadow-[var(--shadow-elevated)] border border-[#dce5f0]"
          >
            <div className="flex justify-between items-center pb-3 border-b border-[#e2e8f0] mb-4">
              <h2 id="modal-order-status-title" className="font-bold text-[#0f2342] text-base">
                Update Status & Penugasan Kurir
              </h2>
              <button
                type="button"
                aria-label="Tutup modal status pesanan"
                onClick={() => setEditingOrder(null)}
                className="p-1 text-[#64748b] hover:text-[#0f2342] rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveOrderStatus(e)} className="space-y-4 text-xs">
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3">
                <p className="font-mono font-bold text-[#0f2342] break-all">{editingOrder.id_pesanan}</p>
                <p className="text-[#475569] mt-0.5">{editingOrder.jenis_cucian}</p>
              </div>

              <div>
                <label htmlFor="modal-status" className="block font-bold text-[#0f2342] mb-1.5">
                  Status Pesanan Baru
                </label>
                <select
                  id="modal-status"
                  value={nextOrderStatus}
                  onChange={(e) => setNextOrderStatus(e.target.value as StatusPesanan)}
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs font-semibold text-[#0f2342]"
                >
                  {ADMIN_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {getOrderStatusMeta(st).label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="modal-kurir-jemput" className="block font-bold text-[#0f2342] mb-1.5">
                  Kurir Jemput (Opsional)
                </label>
                <select
                  id="modal-kurir-jemput"
                  value={selectedKurirJemput}
                  onChange={(e) => setSelectedKurirJemput(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs text-[#0f2342]"
                >
                  <option value="">-- Tidak diubah / Pilih Kurir Jemput --</option>
                  {couriers.map((k) => (
                    <option key={k.id_user} value={k.id_user}>
                      {k.nama_lengkap} ({k.is_active ? 'Aktif' : 'Nonaktif'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="modal-kurir-antar" className="block font-bold text-[#0f2342] mb-1.5">
                  Kurir Antar (Disarankan saat Siap Diantar)
                </label>
                <select
                  id="modal-kurir-antar"
                  value={selectedKurirAntar}
                  onChange={(e) => setSelectedKurirAntar(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs text-[#0f2342]"
                >
                  <option value="">-- Tidak diubah / Pilih Kurir Antar --</option>
                  {couriers.map((k) => (
                    <option key={k.id_user} value={k.id_user}>
                      {k.nama_lengkap} ({k.is_active ? 'Aktif' : 'Nonaktif'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="modal-berat" className="block font-bold text-[#0f2342] mb-1.5">
                  Berat Aktual di Outlet (kg, opsional)
                </label>
                <input
                  id="modal-berat"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={actualWeightInput}
                  onChange={(e) => setActualWeightInput(e.target.value)}
                  placeholder="Misal: 4.5"
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs text-[#0f2342] tabular-nums"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#e2e8f0]">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 h-9 rounded-lg text-[#475569] hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingOrderStatus}
                  className="bg-[#1d56d8] hover:bg-[#1646b8] text-white font-bold px-5 h-9 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
                >
                  {isUpdatingOrderStatus ? 'Menyimpan...' : 'Simpan Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: KONFIRMASI PEMBAYARAN KASIR / COD
      ========================================================================== */}
      {cashierOrder && (() => {
        const isCashierAlreadySettled =
          cashierTrxInfo?.status_pembayaran === 'settlement' ||
          cashierTrxInfo?.status_pembayaran === 'success';
        const cashierStatusMeta = cashierTrxInfo
          ? getPaymentStatusMeta(cashierTrxInfo.status_pembayaran)
          : null;

        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) closeCashierModal();
            }}
            className="fixed inset-0 bg-[#0f2342]/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-cashier-title"
              className="animate-enter bg-white rounded-2xl max-w-md w-full p-5 shadow-[var(--shadow-elevated)] border border-[#dce5f0]"
            >
              <div className="flex justify-between items-center pb-3 border-b border-[#e2e8f0] mb-4">
                <h2 id="modal-cashier-title" className="font-bold text-[#0f2342] text-base">
                  Konfirmasi Pembayaran Kasir / COD
                </h2>
                <button
                  type="button"
                  aria-label="Tutup modal konfirmasi kasir"
                  onClick={closeCashierModal}
                  className="p-1 text-[#64748b] hover:text-[#0f2342] rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={(e) => void handleConfirmCashier(e)} className="space-y-4 text-xs">
                {isLoadingCashierTrx && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#c7dafc] bg-[#eef4ff] px-3 py-2.5 text-[#1d56d8]">
                    <CircleNotch size={16} weight="bold" className="animate-spin shrink-0" aria-hidden="true" />
                    <span className="font-medium">
                      Mengambil ID transaksi pesanan dari server...
                    </span>
                  </div>
                )}

                {!isLoadingCashierTrx && cashierTrxInfo && cashierStatusMeta && (
                  <div
                    className={`rounded-xl border px-3 py-2.5 space-y-1.5 ${
                      isCashierAlreadySettled
                        ? 'border-emerald-200 bg-emerald-50/80'
                        : 'border-[#dce5f0] bg-[#f8fafc]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${cashierStatusMeta.badgeClass}`}
                      >
                        {cashierStatusMeta.label}
                      </span>
                      <span className="font-bold text-[#0f2342] tabular-nums">
                        {formatRupiah(cashierTrxInfo.nominal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-black/5">
                      <span className="font-mono text-[11px] text-[#475569] truncate">
                        ID Trx: {cashierTrxInfo.id_transaksi}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowManualTrxInput((prev) => !prev)}
                        className="text-[11px] font-semibold text-[#1d56d8] hover:underline shrink-0 cursor-pointer"
                      >
                        {showManualTrxInput ? 'Sembunyikan' : 'Ubah ID manual'}
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                      <span>
                        Metode:{' '}
                        <strong className="text-[#0f2342]">
                          {getPaymentMethodLabel(cashierTrxInfo.metode_pembayaran)}
                        </strong>
                      </span>
                      {cashierTrxInfo.midtrans_order_id && (
                        <span className="font-mono text-[10px] truncate max-w-[200px]">
                          {cashierTrxInfo.midtrans_order_id}
                        </span>
                      )}
                    </div>
                    {isCashierAlreadySettled && (
                      <p className="text-[11px] font-medium text-emerald-700">
                        Pembayaran untuk transaksi ini sudah lunas.
                      </p>
                    )}
                    {!isCashierAlreadySettled &&
                      !isCashPaymentMethod(cashierTrxInfo.metode_pembayaran) && (
                        <button
                          type="button"
                          disabled={isSyncingMidtrans || isConfirmingCashier}
                          onClick={() => void handleSyncMidtransAdmin()}
                          className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#c7dafc] bg-white hover:bg-[#eef4ff] text-[#1d56d8] font-semibold text-[11px] h-8 px-3 cursor-pointer active:scale-[0.98] disabled:opacity-60"
                        >
                          {isSyncingMidtrans ? (
                            <CircleNotch size={13} weight="bold" className="animate-spin" aria-hidden="true" />
                          ) : (
                            <ArrowCounterClockwise size={13} weight="bold" aria-hidden="true" />
                          )}
                          <span>
                            {isSyncingMidtrans
                              ? 'Menyinkronkan Midtrans...'
                              : 'Sinkronkan Status dari Midtrans'}
                          </span>
                        </button>
                      )}
                  </div>
                )}

                {!isLoadingCashierTrx && cashierTrxError && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800">
                    <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span className="text-[11px] font-medium leading-relaxed">
                      {cashierTrxError}
                    </span>
                  </div>
                )}

                {(!cashierTrxInfo || showManualTrxInput) && (
                  <div>
                    <label htmlFor="kasir-trx-id" className="block font-bold text-[#0f2342] mb-1.5">
                      ID Transaksi (UUID)
                    </label>
                    <input
                      id="kasir-trx-id"
                      type="text"
                      required
                      value={transaksiIdInput}
                      onChange={(e) => setTransaksiIdInput(e.target.value)}
                      placeholder="Masukkan UUID transaksi..."
                      className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 font-mono text-xs text-[#0f2342]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="kasir-metode" className="block font-bold text-[#0f2342] mb-1.5">
                    Metode Pembayaran
                  </label>
                  <select
                    id="kasir-metode"
                    value={cashierMethod}
                    onChange={(e) =>
                      setCashierMethod(e.target.value as 'tunai_counter' | 'cod')
                    }
                    className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs font-semibold text-[#0f2342]"
                  >
                    <option value="tunai_counter">Tunai Counter / Kasir Toko</option>
                    <option value="cod">COD (Tunai Kurir)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="kasir-catatan" className="block font-bold text-[#0f2342] mb-1.5">
                    Catatan Konfirmasi
                  </label>
                  <input
                    id="kasir-catatan"
                    type="text"
                    value={cashierCatatan}
                    onChange={(e) => setCashierCatatan(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs text-[#0f2342]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#e2e8f0]">
                  <button
                    type="button"
                    onClick={closeCashierModal}
                    className="px-4 h-9 rounded-lg text-[#475569] hover:bg-slate-100 font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isLoadingCashierTrx || isConfirmingCashier || isCashierAlreadySettled
                    }
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 h-9 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
                  >
                    {isConfirmingCashier ? 'Memproses...' : 'Konfirmasi Lunas'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* =========================================================================
          MODAL: TAMBAH / EDIT LAYANAN
      ========================================================================== */}
      {isServiceModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsServiceModalOpen(false);
          }}
          className="fixed inset-0 bg-[#0f2342]/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-service-title"
            className="animate-enter bg-white rounded-2xl max-w-md w-full p-5 shadow-[var(--shadow-elevated)] border border-[#dce5f0]"
          >
            <div className="flex justify-between items-center pb-3 border-b border-[#e2e8f0] mb-4">
              <h2 id="modal-service-title" className="font-bold text-[#0f2342] text-base">
                {editingService ? 'Edit Layanan' : 'Tambah Layanan Baru'}
              </h2>
              <button
                type="button"
                aria-label="Tutup modal layanan"
                onClick={() => setIsServiceModalOpen(false)}
                className="p-1 text-[#64748b] hover:text-[#0f2342] rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={serviceForm.handleSubmit(handleSaveService)}
              noValidate
              className="space-y-4 text-xs"
            >
              <div>
                <label htmlFor="service-name" className="block font-bold text-[#0f2342] mb-1.5">
                  Jenis Layanan
                </label>
                <input
                  id="service-name"
                  type="text"
                  disabled={isSavingService}
                  placeholder="Contoh: Cuci Komplit Reguler"
                  {...serviceForm.register('jenis_layanan')}
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs text-[#0f2342]"
                />
                {serviceForm.formState.errors.jenis_layanan && (
                  <p className="text-[11px] text-red-600 mt-1 font-medium">
                    {serviceForm.formState.errors.jenis_layanan.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="service-price" className="block font-bold text-[#0f2342] mb-1.5">
                  Tarif per kg (Rp)
                </label>
                <input
                  id="service-price"
                  type="number"
                  min={1000}
                  step={500}
                  disabled={isSavingService}
                  {...serviceForm.register('tarif', { valueAsNumber: true })}
                  className="w-full bg-[#f8fafc] border border-[#cbd5e1] rounded-lg p-2.5 text-xs font-bold text-[#0f2342] tabular-nums"
                />
                {serviceForm.formState.errors.tarif && (
                  <p className="text-[11px] text-red-600 mt-1 font-medium">
                    {serviceForm.formState.errors.tarif.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#e2e8f0]">
                <button
                  type="button"
                  onClick={() => setIsServiceModalOpen(false)}
                  className="px-4 h-9 rounded-lg text-[#475569] hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingService}
                  className="bg-[#1d56d8] hover:bg-[#1646b8] text-white font-bold px-5 h-9 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
                >
                  {isSavingService ? 'Menyimpan...' : 'Simpan Layanan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: HAPUS LAYANAN
      ========================================================================== */}
      {serviceToDelete && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setServiceToDelete(null);
          }}
          className="fixed inset-0 bg-[#0f2342]/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-delete-service-title"
            className="animate-enter bg-white rounded-2xl max-w-sm w-full p-5 shadow-[var(--shadow-elevated)] border border-red-200"
          >
            <h2 id="modal-delete-service-title" className="font-bold text-red-900 text-base mb-2">
              Hapus Layanan?
            </h2>
            <p className="text-xs text-[#475569] leading-relaxed">
              Apakah Anda yakin ingin menghapus layanan{' '}
              <strong className="text-[#0f2342]">{serviceToDelete.jenis_layanan}</strong> (
              {formatRupiah(serviceToDelete.tarif)}/kg)?
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setServiceToDelete(null)}
                className="px-4 h-9 rounded-lg text-xs font-semibold text-[#475569] hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingService}
                onClick={() => void handleConfirmDeleteService()}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 h-9 rounded-lg cursor-pointer active:scale-[0.98] disabled:opacity-60"
              >
                {isDeletingService ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
