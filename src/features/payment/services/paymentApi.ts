import { httpClient, unwrapApiData } from '../../../core/api/httpClient';
import { AppApiError, type IApiResponse } from '../../../core/types/api.types';
import type { CheckoutResponse, CustomerPaymentMethod, PaymentStatus } from '../types/payment.types';

// Backend có thể gọi lần lượt API lấy token và tạo đơn PayPal, mỗi lần tối đa 15 giây.
const CHECKOUT_TIMEOUT_MS = 35_000;

/** Đọc trạng thái thật theo mã đơn mà các cổng trả về. */
export async function readPaymentByCode(code: string, signal: AbortSignal) {
  const path = '/payments/status-by-code/' + encodeURIComponent(code);
  const { data } = await httpClient.get<IApiResponse<PaymentStatus>>(path, { signal });
  const payment = unwrapApiData(data);
  // Không hiển thị kết quả nếu định danh phản hồi không cùng mã đã yêu cầu.
  if (payment.bookingCode !== code) throw new AppApiError('Không xác minh được mã đơn thanh toán.', 502, 'PAYMENT_REFERENCE_MISMATCH');
  return payment;
}

/** Đọc trạng thái bằng ID khi người dùng đang ở màn chọn cổng. */
export async function readPaymentById(id: number, signal?: AbortSignal) {
  const { data } = await httpClient.get<IApiResponse<PaymentStatus>>('/payments/status/' + id, { signal });
  const payment = unwrapApiData(data);
  // Chặn trạng thái của phản hồi không khớp đơn đang thao tác.
  if (payment.bookingId !== id) throw new AppApiError('Không xác minh được đơn thanh toán.', 502, 'PAYMENT_REFERENCE_MISMATCH');
  return payment;
}

/** Chỉ gửi ID và phương thức; không truyền giá, trạng thái hay URL từ client. */
export async function startCheckout(bookingId: number, method: CustomerPaymentMethod) {
  const { data } = await httpClient.post<IApiResponse<CheckoutResponse>>('/payments/checkout', {
    bookingId, method,
  }, { timeout: CHECKOUT_TIMEOUT_MS });
  const checkout = unwrapApiData(data);
  // Kiểm tra ID và kiểu cờ trước khi diễn giải kết quả, kể cả nhánh 0 đồng.
  if (checkout.bookingId !== bookingId || typeof checkout.paymentRequired !== 'boolean') {
    throw new AppApiError('Không xác minh được yêu cầu thanh toán.', 502, 'INVALID_CHECKOUT_RESPONSE');
  }
  return checkout;
}
