// Chỉ các cổng trực tuyến dành cho khách; CASH thuộc quy trình tại quầy.
export const customerPaymentMethods = [
  { value: 'MOMO', label: 'MoMo', description: 'Thanh toán bằng ví MoMo.' },
  { value: 'VNPAY', label: 'VNPay', description: 'Thanh toán qua cổng VNPay.' },
  { value: 'PAYPAL', label: 'PayPal', description: 'Thanh toán qua tài khoản PayPal.' },
] as const;

// Giá chỉ lấy từ thông tin chuẩn bị thanh toán do backend trả.
export type CustomerPaymentMethod = (typeof customerPaymentMethods)[number]['value'];
export type PaymentState = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';

// Kết quả trạng thái do API bảo vệ theo tài khoản trả về.
export interface PaymentStatus {
  bookingId: number;
  bookingCode: string;
  status: PaymentState;
  // Lần trả vừa rồi không thành công nhưng đơn vẫn còn hạn.
  isLastAttemptFailed?: boolean;
  // Có khoản tiền đã nhận sẽ được hoàn lại.
  hasPendingRefund?: boolean;
  expiredAt?: string;
  paymentMethod?: string;
  transactionCode?: string;
  paymentDate?: string;
}

// Đơn 0 đồng trả paymentRequired=false và không có URL cổng.
export interface CheckoutResponse {
  bookingId: number;
  payUrl: string;
  paymentRequired: boolean;
}

/** Chỉ chọn phương thức được phép hiển thị trên web khách hàng. */
export function readCustomerPaymentMethod(value: unknown) {
  return customerPaymentMethods.find((method) => method.value === value);
}
