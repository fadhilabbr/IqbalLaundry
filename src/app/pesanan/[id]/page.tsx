import React from 'react';
import type { Metadata } from 'next';
import OrderPaymentCallbackView from '@/components/pelanggan/OrderPaymentCallbackView';

export const metadata: Metadata = {
  title: 'Status Pembayaran Pesanan',
};

function firstQueryValue(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export default async function OrderPaymentCallbackPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const query = await searchParams;

  return (
    <OrderPaymentCallbackView
      orderId={id}
      midtransOrderId={firstQueryValue(query.order_id)}
      statusCode={firstQueryValue(query.status_code)}
      transactionStatus={firstQueryValue(query.transaction_status)}
    />
  );
}
