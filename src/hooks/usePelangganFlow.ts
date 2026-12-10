'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useApp } from '@/context/AppContext';
import { ApiError } from '@/lib/api/client';
import { getLayananList } from '@/lib/api/layanan.api';
import { getPelangganMe } from '@/lib/api/pelanggan.api';
import { createPesanan, trackGuestPesanan } from '@/lib/api/pesanan.api';
import { getVouchers } from '@/lib/api/voucher.api';
import { parseDecimal } from '@/lib/format';
import {
  GuestRecentOrder,
  readGuestRecentOrders,
  removeGuestRecentOrder,
  saveGuestRecentOrder,
} from '@/lib/guestHistory';
import { getPaymentStatusMeta, isPaymentSettled } from '@/lib/status';
import {
  guestTrackSchema,
  GuestTrackFormValues,
  orderAddressSchema,
  OrderAddressFormValues,
  orderDetailsSchema,
  OrderDetailsFormValues,
} from '@/lib/validations';
import {
  CreatePesananResponse,
  GuestView,
  Layanan,
  TrackPesananResponse,
  Voucher,
} from '@/types';

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export function usePelangganFlow({
  embeddedMode,
}: {
  embeddedMode?: 'member';
} = {}) {
  'use no memo';

  const {
    currentUser,
    guestView,
    setGuestView,
    guestSelectedService,
    setGuestSelectedService,
    preselectedVoucherId,
    setPreselectedVoucherId,
    showToast,
  } = useApp();

  const isMemberEmbedded = embeddedMode === 'member';
  const [localView, setLocalView] = useState<GuestView>('PILIH_LAYANAN');
  const view = isMemberEmbedded ? localView : guestView;
  const setView = isMemberEmbedded ? setLocalView : setGuestView;

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedServiceRef = useRef<Layanan | null>(guestSelectedService);

  useEffect(() => {
    selectedServiceRef.current = guestSelectedService;
  }, [guestSelectedService]);

  const [services, setServices] = useState<Layanan[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [quickServiceId, setQuickServiceId] = useState<string>('');
  const [quickWeight, setQuickWeight] = useState<number>(3);

  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [selectedVoucherId, setSelectedVoucherId] = useState<string>('');

  const [paymentMethod, setPaymentMethod] = useState<'midtrans_online' | 'tunai_cod'>(
    'midtrans_online'
  );
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [orderSubmitError, setOrderSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<CreatePesananResponse | null>(null);
  const [lastOrderPhone, setLastOrderPhone] = useState<string>('');
  const [livePaymentStatus, setLivePaymentStatus] = useState<string | null>(null);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [isTracking, setIsTracking] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackPesananResponse | null>(null);
  const [recentGuestOrders, setRecentGuestOrders] = useState<GuestRecentOrder[]>([]);
  const [openingRecentId, setOpeningRecentId] = useState<string | null>(null);
  const [isOutletOpen, setIsOutletOpen] = useState<boolean | null>(null);

  const detailsForm = useForm<OrderDetailsFormValues>({
    resolver: zodResolver(orderDetailsSchema),
    defaultValues: {
      nama_pemesan: '',
      no_telp: '',
      jenis_cucian: 'Pakaian Sehari-hari',
      berat_perkiraan: 3,
    },
  });

  const addressForm = useForm<OrderAddressFormValues>({
    resolver: zodResolver(orderAddressSchema),
    defaultValues: {
      alamat_jemput: '',
      latitude: undefined,
      longitude: undefined,
    },
  });

  const trackForm = useForm<GuestTrackFormValues>({
    resolver: zodResolver(guestTrackSchema),
    defaultValues: {
      id_pesanan: '',
      no_telp: '',
    },
  });

  const watchedWeight = useWatch({ control: detailsForm.control, name: 'berat_perkiraan' });
  const watchedCustomerName = useWatch({ control: detailsForm.control, name: 'nama_pemesan' });
  const watchedPhone = useWatch({ control: detailsForm.control, name: 'no_telp' });
  const watchedJenisCucian = useWatch({ control: detailsForm.control, name: 'jenis_cucian' });
  const watchedAddress = useWatch({ control: addressForm.control, name: 'alamat_jemput' });
  const watchedLat = useWatch({ control: addressForm.control, name: 'latitude' });
  const watchedLng = useWatch({ control: addressForm.control, name: 'longitude' });

  const safeWeight = Number.isFinite(watchedWeight) && watchedWeight >= 0.5 ? watchedWeight : 0;

  const loadServices = useCallback(async () => {
    setServicesLoading(true);
    setServicesError(null);
    try {
      const res = await getLayananList();
      const list = Array.isArray(res.data) ? res.data : [];
      setServices(list);
      if (list.length > 0 && !selectedServiceRef.current) {
        setGuestSelectedService(list[0]);
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat daftar layanan laundry.';
      setServicesError(msg);
    } finally {
      setServicesLoading(false);
    }
  }, [setGuestSelectedService]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      void loadServices();
    });
    return () => {
      cancelled = true;
    };
  }, [loadServices]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'user') return;
    let cancelled = false;

    const loadMemberContext = async () => {
      try {
        const [profileRes, voucherRes] = await Promise.allSettled([
          getPelangganMe(),
          getVouchers(),
        ]);
        if (cancelled) return;

        if (profileRes.status === 'fulfilled' && profileRes.value.data) {
          const p = profileRes.value.data;
          if (!detailsForm.getValues('nama_pemesan')) {
            detailsForm.setValue('nama_pemesan', p.nama_lengkap);
          }
          if (!detailsForm.getValues('no_telp')) {
            detailsForm.setValue('no_telp', p.no_telp);
          }
          if (!addressForm.getValues('alamat_jemput') && p.alamat) {
            addressForm.setValue('alamat_jemput', p.alamat);
          }
          if (p.latitude !== null && addressForm.getValues('latitude') === undefined) {
            addressForm.setValue('latitude', p.latitude);
          }
          if (p.longitude !== null && addressForm.getValues('longitude') === undefined) {
            addressForm.setValue('longitude', p.longitude);
          }
        }

        if (voucherRes.status === 'fulfilled' && Array.isArray(voucherRes.value.data)) {
          setVouchers(voucherRes.value.data);
        }
      } catch {
        // Non-blocking fallback
      }
    };

    void loadMemberContext();
    return () => {
      cancelled = true;
    };
  }, [currentUser, detailsForm, addressForm]);

  useEffect(() => {
    if (!preselectedVoucherId || vouchers.length === 0) return;
    if (!vouchers.some((v) => v.id_voucher === preselectedVoucherId)) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        setSelectedVoucherId(preselectedVoucherId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [preselectedVoucherId, vouchers]);

  useEffect(() => {
    if (!isTermsModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTermsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTermsModalOpen]);

  useEffect(() => {
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
    if (!clientKey || typeof document === 'undefined') return;
    if (document.getElementById('midtrans-snap-script')) return;

    const script = document.createElement('script');
    script.id = 'midtrans-snap-script';
    script.src =
      process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ||
      'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.async = true;
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setRecentGuestOrders(readGuestRecentOrders());
      try {
        const wibHour = Number(
          new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            hour12: false,
          }).format(new Date())
        );
        setIsOutletOpen(Number.isFinite(wibHour) ? wibHour >= 8 && wibHour < 21 : null);
      } catch {
        setIsOutletOpen(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeService = guestSelectedService || services[0] || null;
  const quickService = services.find((s) => s.id_layanan === quickServiceId) || activeService;
  const quickEstimateTotal =
    (quickService ? parseDecimal(quickService.tarif) : 0) * quickWeight;
  const lowestTarif =
    services.length > 0
      ? services.reduce((min, item) => {
          const val = parseDecimal(item.tarif);
          return val > 0 && (min === null || val < min) ? val : min;
        }, null as number | null)
      : null;

  const selectedVoucher = vouchers.find((v) => v.id_voucher === selectedVoucherId) || null;
  const serviceTarif = activeService ? parseDecimal(activeService.tarif) : 0;
  const estimatedServiceSubtotal = serviceTarif * safeWeight;
  const voucherDiscount = selectedVoucher ? parseDecimal(selectedVoucher.nilai_diskon) : 0;
  const estimatedNetBeforeLogistics = Math.max(0, estimatedServiceSubtotal - voucherDiscount);

  const trx = createdOrder?.transaksi;
  const trxMethod = trx?.metode_pembayaran || paymentMethod;
  const isMidtransOrder = trxMethod === 'midtrans_online';
  const effectivePayStatus = livePaymentStatus || trx?.status_pembayaran || 'pending';
  const hasMidtransLink = Boolean(trx?.snap_token || trx?.snap_url);
  const settled = isPaymentSettled(effectivePayStatus);

  const handleCopy = async (value: string, key: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedKey(key);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
      showToast(`${label} ${value} disalin ke clipboard.`, 'success');
    } catch {
      showToast(`Gagal menyalin ${label.toLowerCase()}.`, 'error');
    }
  };

  const resetForNewOrder = () => {
    setCreatedOrder(null);
    setLivePaymentStatus(null);
    setOrderSubmitError(null);
    setSelectedVoucherId('');
    setPreselectedVoucherId('');
    setView('PILIH_LAYANAN');
  };

  const handleStartQuickOrder = () => {
    if (!quickService) {
      setView('PILIH_LAYANAN');
      return;
    }
    setCreatedOrder(null);
    setLivePaymentStatus(null);
    setOrderSubmitError(null);
    setGuestSelectedService(quickService);
    detailsForm.setValue('berat_perkiraan', quickWeight, { shouldValidate: true });
    setView('PESAN');
  };

  const handleSelectService = (srv: Layanan) => {
    setCreatedOrder(null);
    setLivePaymentStatus(null);
    setOrderSubmitError(null);
    setGuestSelectedService(srv);
    setView('PESAN');
  };

  const handleProceedToDetails = () => {
    if (!activeService) {
      showToast('Pilih salah satu layanan terlebih dahulu.', 'info');
      return;
    }
    setCreatedOrder(null);
    setLivePaymentStatus(null);
    setOrderSubmitError(null);
    setGuestSelectedService(activeService);
    setView('PESAN');
  };

  const onDetailsValid = () => {
    setOrderSubmitError(null);
    setView('ALAMAT');
  };

  const onDetailsInvalid = () => {
    showToast('Mohon periksa kembali data pemesan dan cucian Anda.', 'error');
  };

  const handleDetectLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Browser Anda tidak mendukung deteksi lokasi GPS.', 'error');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        addressForm.setValue('latitude', lat, { shouldValidate: true });
        addressForm.setValue('longitude', lng, { shouldValidate: true });
        setIsLocating(false);
        showToast(`Koordinat terdeteksi (${lat}, ${lng}).`, 'success');
      },
      () => {
        setIsLocating(false);
        showToast('Tidak dapat mengakses lokasi GPS. Silakan isi alamat secara manual.', 'info');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const onAddressValid = () => {
    setOrderSubmitError(null);
    setView('KONFIRMASI');
  };

  const handleCreateOrder = async () => {
    if (!activeService || isCreatingOrder) return;
    setOrderSubmitError(null);
    setIsCreatingOrder(true);

    const details = detailsForm.getValues();
    const addr = addressForm.getValues();

    try {
      const res = await createPesanan({
        id_layanan: activeService.id_layanan,
        ...(selectedVoucherId ? { id_voucher: selectedVoucherId } : {}),
        jenis_cucian: details.jenis_cucian.trim(),
        berat_perkiraan: details.berat_perkiraan,
        alamat_jemput: addr.alamat_jemput.trim(),
        ...(typeof addr.latitude === 'number' && Number.isFinite(addr.latitude)
          ? { latitude: addr.latitude }
          : {}),
        ...(typeof addr.longitude === 'number' && Number.isFinite(addr.longitude)
          ? { longitude: addr.longitude }
          : {}),
        nama_pemesan: details.nama_pemesan.trim(),
        no_telp: details.no_telp.trim(),
        metode_pembayaran: paymentMethod,
      });

      const created = res.data;
      setCreatedOrder(created);
      setLastOrderPhone(details.no_telp.trim());
      setLivePaymentStatus(created.transaksi?.status_pembayaran ?? null);
      setPreselectedVoucherId('');
      setRecentGuestOrders(
        saveGuestRecentOrder({
          id_pesanan: created.id_pesanan,
          no_telp: details.no_telp.trim(),
          jenis_cucian: created.jenis_cucian,
          berat: created.berat,
          total_harga: created.total_harga,
          status_pesanan: created.status_pesanan,
          status_pembayaran: created.transaksi?.status_pembayaran,
          updated_at: created.created_at || new Date().toISOString(),
        })
      );
      trackForm.setValue('id_pesanan', created.id_pesanan);
      trackForm.setValue('no_telp', details.no_telp.trim());
      showToast(res.message || `Pesanan ${created.id_pesanan} berhasil dibuat.`, 'success');
      setView('HASIL');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Gagal membuat pesanan. Periksa koneksi backend Anda.';
      setOrderSubmitError(msg);
      showToast(msg, 'error');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const handleRefreshPaymentStatus = async () => {
    if (!createdOrder || !lastOrderPhone || isCheckingPayment) return;
    setIsCheckingPayment(true);
    try {
      const res = await trackGuestPesanan({
        id_pesanan: createdOrder.id_pesanan,
        no_telp: lastOrderPhone,
      });
      setTrackedOrder(res.data);
      setLivePaymentStatus(res.data.status_pembayaran);
      setCreatedOrder((prev) =>
        prev ? { ...prev, status_pesanan: res.data.status_pesanan } : prev
      );
      setRecentGuestOrders(
        saveGuestRecentOrder({
          id_pesanan: res.data.id_pesanan,
          no_telp: lastOrderPhone,
          jenis_cucian: res.data.jenis_cucian,
          berat: res.data.berat,
          total_harga: res.data.total_harga,
          status_pesanan: res.data.status_pesanan,
          status_pembayaran: res.data.status_pembayaran,
          updated_at: new Date().toISOString(),
        })
      );
      if (isPaymentSettled(res.data.status_pembayaran)) {
        showToast('Pembayaran sudah terverifikasi lunas.', 'success');
      } else {
        showToast(
          `Status pembayaran: ${getPaymentStatusMeta(res.data.status_pembayaran).label}.`,
          'info'
        );
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memeriksa status pembayaran.';
      showToast(msg, 'error');
    } finally {
      setIsCheckingPayment(false);
    }
  };

  const handlePayWithMidtrans = () => {
    const currentTrx = createdOrder?.transaksi;
    if (!currentTrx) return;

    if (currentTrx.snap_token && typeof window !== 'undefined' && window.snap) {
      window.snap.pay(currentTrx.snap_token, {
        onSuccess: () => void handleRefreshPaymentStatus(),
        onPending: () => void handleRefreshPaymentStatus(),
        onError: () => showToast('Pembayaran Midtrans gagal diproses.', 'error'),
        onClose: () => void handleRefreshPaymentStatus(),
      });
      return;
    }

    if (currentTrx.snap_url) {
      window.open(currentTrx.snap_url, '_blank', 'noopener,noreferrer');
      showToast('Halaman pembayaran Midtrans dibuka di tab baru.', 'info');
      return;
    }

    showToast('Tautan pembayaran Midtrans belum tersedia untuk transaksi ini.', 'error');
  };

  const handleTrackSubmit = async (data: GuestTrackFormValues) => {
    if (isTracking) return;
    setTrackError(null);
    setIsTracking(true);
    try {
      const res = await trackGuestPesanan({
        id_pesanan: data.id_pesanan.trim(),
        no_telp: data.no_telp.trim(),
      });
      setTrackedOrder(res.data);
      setRecentGuestOrders(
        saveGuestRecentOrder({
          id_pesanan: res.data.id_pesanan,
          no_telp: data.no_telp.trim(),
          jenis_cucian: res.data.jenis_cucian,
          berat: res.data.berat,
          total_harga: res.data.total_harga,
          status_pesanan: res.data.status_pesanan,
          status_pembayaran: res.data.status_pembayaran,
          updated_at: new Date().toISOString(),
        })
      );
      setView('LACAK');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Pesanan tidak ditemukan atau nomor WhatsApp tidak cocok.';
      setTrackError(msg);
      showToast(msg, 'error');
    } finally {
      setIsTracking(false);
    }
  };

  const handleTrackCreatedOrderNow = async () => {
    if (!createdOrder || !lastOrderPhone) {
      setView('LACAK');
      return;
    }
    setIsTracking(true);
    setTrackError(null);
    try {
      const res = await trackGuestPesanan({
        id_pesanan: createdOrder.id_pesanan,
        no_telp: lastOrderPhone,
      });
      setTrackedOrder(res.data);
      setRecentGuestOrders(
        saveGuestRecentOrder({
          id_pesanan: res.data.id_pesanan,
          no_telp: lastOrderPhone,
          jenis_cucian: res.data.jenis_cucian,
          berat: res.data.berat,
          total_harga: res.data.total_harga,
          status_pesanan: res.data.status_pesanan,
          status_pembayaran: res.data.status_pembayaran,
          updated_at: new Date().toISOString(),
        })
      );
      setView('LACAK');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat pelacakan pesanan.';
      setTrackError(msg);
      setView('LACAK');
    } finally {
      setIsTracking(false);
    }
  };

  const handleOpenRecentOrder = async (item: GuestRecentOrder) => {
    if (openingRecentId) return;
    setOpeningRecentId(item.id_pesanan);
    setTrackError(null);
    trackForm.setValue('id_pesanan', item.id_pesanan);
    trackForm.setValue('no_telp', item.no_telp);
    try {
      const res = await trackGuestPesanan({
        id_pesanan: item.id_pesanan,
        no_telp: item.no_telp,
      });
      setTrackedOrder(res.data);
      setRecentGuestOrders(
        saveGuestRecentOrder({
          id_pesanan: res.data.id_pesanan,
          no_telp: item.no_telp,
          jenis_cucian: res.data.jenis_cucian,
          berat: res.data.berat,
          total_harga: res.data.total_harga,
          status_pesanan: res.data.status_pesanan,
          status_pembayaran: res.data.status_pembayaran,
          updated_at: new Date().toISOString(),
        })
      );
      setView('LACAK');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal memuat progres pesanan.';
      setTrackError(msg);
      showToast(msg, 'error');
      setTrackedOrder(null);
      setView('LACAK');
    } finally {
      setOpeningRecentId(null);
    }
  };

  const handleRemoveRecentOrder = (idPesanan: string) => {
    setRecentGuestOrders(removeGuestRecentOrder(idPesanan));
  };

  return {
    currentUser,
    isMemberEmbedded,
    view,
    setView,
    services,
    servicesLoading,
    servicesError,
    loadServices,
    isTermsModalOpen,
    setIsTermsModalOpen,
    quickServiceId,
    setQuickServiceId,
    quickWeight,
    setQuickWeight,
    quickService,
    quickEstimateTotal,
    lowestTarif,
    activeService,
    setGuestSelectedService,
    vouchers,
    selectedVoucherId,
    setSelectedVoucherId,
    preselectedVoucherId,
    selectedVoucher,
    paymentMethod,
    setPaymentMethod,
    isCreatingOrder,
    orderSubmitError,
    createdOrder,
    copiedKey,
    isCheckingPayment,
    isLocating,
    isTracking,
    trackError,
    trackedOrder,
    setTrackedOrder,
    setTrackError,
    recentGuestOrders,
    openingRecentId,
    isOutletOpen,
    detailsForm,
    addressForm,
    trackForm,
    safeWeight,
    watchedCustomerName,
    watchedPhone,
    watchedJenisCucian,
    watchedAddress,
    watchedLat,
    watchedLng,
    estimatedServiceSubtotal,
    voucherDiscount,
    estimatedNetBeforeLogistics,
    trx,
    isMidtransOrder,
    effectivePayStatus,
    hasMidtransLink,
    settled,
    handleCopy,
    resetForNewOrder,
    handleStartQuickOrder,
    handleSelectService,
    handleProceedToDetails,
    onDetailsValid,
    onDetailsInvalid,
    handleDetectLocation,
    onAddressValid,
    handleCreateOrder,
    handleRefreshPaymentStatus,
    handlePayWithMidtrans,
    handleTrackSubmit,
    handleTrackCreatedOrderNow,
    handleOpenRecentOrder,
    handleRemoveRecentOrder,
  };
}
