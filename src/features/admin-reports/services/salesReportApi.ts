import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import type { IApiResponse } from '../../../core/types/api.types';

export interface SalesReport {
  totals: { orders: number; tickets: number; concessionAmount: number; revenue: number };
  cinemas: Array<{ cinemaId: number; cinemaName: string; orders: number; tickets: number; concessionAmount: number; revenue: number }>;
  concessions: Array<{ productId: number; productName: string; quantity: number; amount: number }>;
  paymentMethods: Array<{ method: string | null; orders: number; revenue: number }>;
}

export interface SalesReportQuery {
  startDate: string;
  endDate: string;
  cinemaId: number | null;
}

// Tên các cách trả tiền; máy chủ trả mã.
export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản tại quầy',
  CARD: 'Quẹt thẻ tại quầy',
  MOMO: 'MoMo',
  VNPAY: 'VNPay',
  PAYPAL: 'PayPal',
  STRIPE: 'Thẻ quốc tế (Stripe)',
};

// Bỏ rạp khi xem toàn hệ thống.
const toParams = ({ startDate, endDate, cinemaId }: SalesReportQuery) => ({ startDate, endDate, cinemaId: cinemaId ?? undefined });

export async function fetchSalesReport(query: SalesReportQuery, signal: AbortSignal): Promise<SalesReport> {
  const { data } = await httpClient.get<IApiResponse<SalesReport>>('/statistics/sales-report', { params: toParams(query), signal });
  return unwrapApiData(data);
}

/** Tải file Excel cùng số liệu đang xem và mở hộp lưu của trình duyệt. */
export async function downloadSalesReport(query: SalesReportQuery): Promise<void> {
  const { data } = await httpClient.get<Blob>('/statistics/sales-report/export', { params: toParams(query), responseType: 'blob' });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `bao-cao-${query.startDate}-${query.endDate}.xlsx`;
  link.click();
  // Trả lại bộ nhớ sau khi trình duyệt đã nhận file.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
