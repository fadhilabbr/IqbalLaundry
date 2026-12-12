'use client';

import React from 'react';
import CustomerDashboardView from './CustomerDashboardView';
import OrderAddressStep from './OrderAddressStep';
import OrderDetailsStep from './OrderDetailsStep';
import OrderResultStep from './OrderResultStep';
import OrderReviewStep from './OrderReviewStep';
import OrderServiceStep from './OrderServiceStep';
import { TermsModal } from './OrderStepChrome';
import OrderTrackView from './OrderTrackView';
import { usePelangganFlow } from '@/hooks/usePelangganFlow';

interface PelangganTamuFlowProps {
  embeddedMode?: 'member';
  onOrderCompletedGoToHistory?: () => void;
}

export default function PelangganTamuFlow({
  embeddedMode,
  onOrderCompletedGoToHistory,
}: PelangganTamuFlowProps = {}) {
  'use no memo';

  const flow = usePelangganFlow({ embeddedMode });

  const wrapperClass = flow.isMemberEmbedded
    ? 'flex-1 flex flex-col gap-5'
    : 'flex-1 flex flex-col min-h-full p-4 sm:p-6 lg:p-8 gap-5';

  return (
    <div className={wrapperClass}>
      {flow.view === 'BERANDA' && !flow.isMemberEmbedded && (
        <CustomerDashboardView
          currentUser={flow.currentUser}
          isOutletOpen={flow.isOutletOpen}
          recentGuestOrders={flow.recentGuestOrders}
          openingRecentId={flow.openingRecentId}
          services={flow.services}
          servicesLoading={flow.servicesLoading}
          servicesError={flow.servicesError}
          quickService={flow.quickService}
          quickWeight={flow.quickWeight}
          quickEstimateTotal={flow.quickEstimateTotal}
          lowestTarif={flow.lowestTarif}
          onSetView={flow.setView}
          onOpenTerms={() => flow.setIsTermsModalOpen(true)}
          onLoadServices={() => void flow.loadServices()}
          onQuickServiceChange={flow.setQuickServiceId}
          onQuickWeightChange={flow.setQuickWeight}
          onStartQuickOrder={flow.handleStartQuickOrder}
          onSelectService={flow.handleSelectService}
          onOpenRecentOrder={(item) => void flow.handleOpenRecentOrder(item)}
          onRemoveRecentOrder={flow.handleRemoveRecentOrder}
        />
      )}

      {flow.view === 'PILIH_LAYANAN' && (
        <OrderServiceStep
          isMemberEmbedded={flow.isMemberEmbedded}
          services={flow.services}
          servicesLoading={flow.servicesLoading}
          servicesError={flow.servicesError}
          activeService={flow.activeService}
          onBackToDashboard={() => flow.setView('BERANDA')}
          onGoToTrack={() => flow.setView('LACAK')}
          onLoadServices={() => void flow.loadServices()}
          onSelectService={flow.setGuestSelectedService}
          onOpenTerms={() => flow.setIsTermsModalOpen(true)}
          onProceed={flow.handleProceedToDetails}
        />
      )}

      {flow.view === 'PESAN' && (
        <OrderDetailsStep
          currentUser={flow.currentUser}
          services={flow.services}
          activeService={flow.activeService}
          vouchers={flow.vouchers}
          selectedVoucherId={flow.selectedVoucherId}
          preselectedVoucherId={flow.preselectedVoucherId}
          paymentMethod={flow.paymentMethod}
          safeWeight={flow.safeWeight}
          estimatedServiceSubtotal={flow.estimatedServiceSubtotal}
          voucherDiscount={flow.voucherDiscount}
          estimatedNetBeforeLogistics={flow.estimatedNetBeforeLogistics}
          detailsForm={flow.detailsForm}
          onSelectServiceObj={flow.setGuestSelectedService}
          onVoucherChange={flow.setSelectedVoucherId}
          onPaymentMethodChange={flow.setPaymentMethod}
          onBack={() => flow.setView('PILIH_LAYANAN')}
          onValidSubmit={flow.onDetailsValid}
          onInvalidSubmit={flow.onDetailsInvalid}
        />
      )}

      {flow.view === 'ALAMAT' && (
        <OrderAddressStep
          addressForm={flow.addressForm}
          watchedAddress={flow.watchedAddress}
          watchedLat={flow.watchedLat}
          watchedLng={flow.watchedLng}
          isLocating={flow.isLocating}
          onDetectLocation={flow.handleDetectLocation}
          onBack={() => flow.setView('PESAN')}
          onValidSubmit={flow.onAddressValid}
        />
      )}

      {flow.view === 'KONFIRMASI' && (
        <OrderReviewStep
          activeService={flow.activeService}
          watchedJenisCucian={flow.watchedJenisCucian}
          safeWeight={flow.safeWeight}
          selectedVoucher={flow.selectedVoucher}
          paymentMethod={flow.paymentMethod}
          estimatedNetBeforeLogistics={flow.estimatedNetBeforeLogistics}
          watchedCustomerName={flow.watchedCustomerName}
          watchedPhone={flow.watchedPhone}
          watchedAddress={flow.watchedAddress}
          orderSubmitError={flow.orderSubmitError}
          isCreatingOrder={flow.isCreatingOrder}
          onBack={() => flow.setView('ALAMAT')}
          onConfirmCreate={() => void flow.handleCreateOrder()}
        />
      )}

      {flow.view === 'HASIL' && (
        <OrderResultStep
          createdOrder={flow.createdOrder}
          trx={flow.trx}
          paymentMethod={flow.paymentMethod}
          isMidtransOrder={flow.isMidtransOrder}
          effectivePayStatus={flow.effectivePayStatus}
          hasMidtransLink={flow.hasMidtransLink}
          settled={flow.settled}
          copiedKey={flow.copiedKey}
          isCheckingPayment={flow.isCheckingPayment}
          isLaunchingMidtrans={flow.isLaunchingMidtrans}
          isTracking={flow.isTracking}
          isMemberEmbedded={flow.isMemberEmbedded}
          currentUser={flow.currentUser}
          onOrderCompletedGoToHistory={onOrderCompletedGoToHistory}
          onCopyOrderId={(id) => void flow.handleCopy(id, 'order-hasil', 'ID Pesanan')}
          onResetForNewOrder={flow.resetForNewOrder}
          onPayWithMidtrans={(forceNew) => void flow.handlePayWithMidtrans(forceNew)}
          onRefreshPaymentStatus={() => void flow.handleRefreshPaymentStatus()}
          onTrackCreatedOrderNow={() => void flow.handleTrackCreatedOrderNow()}
          onNavigateStep={flow.setView}
        />
      )}

      {flow.view === 'LACAK' && (
        <OrderTrackView
          trackForm={flow.trackForm}
          isTracking={flow.isTracking}
          isPayingTracked={flow.isPayingTracked}
          isRefreshingTracked={flow.isRefreshingTracked}
          trackError={flow.trackError}
          trackedOrder={flow.trackedOrder}
          onSubmitTrack={(data) => void flow.handleTrackSubmit(data)}
          onPayTrackedOrder={() => void flow.handlePayTrackedOrder()}
          onRefreshTrackedOrder={() => void flow.handleRefreshTrackedOrder()}
          onClearTrackedOrder={() => {
            flow.setTrackedOrder(null);
            flow.setTrackError(null);
          }}
          onBackToDashboard={() => flow.setView('BERANDA')}
          onGoToCreateOrder={() => flow.setView('PILIH_LAYANAN')}
        />
      )}

      <TermsModal
        isOpen={flow.isTermsModalOpen}
        onClose={() => flow.setIsTermsModalOpen(false)}
      />
    </div>
  );
}
